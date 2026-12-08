/**
 * Link index diagnostics (spec 05 KNW-249, KNW-250).
 *
 * GET  /api/link-index/diagnostics?workspaceId=
 *   The numbers the diagnostics page shows, labelled by the core key list so the screen and the
 *   printed sheet agree, plus the actions this build offers.
 * POST /api/link-index/diagnostics?workspaceId=  { action: 'prune-orphans' | 'rebuild-workspace' }
 *   Pruning removes rows whose page is gone and answers how many. Rebuild walks the workspace in
 *   batches and answers the build progress and summary, so the panel can show what it did.
 */
import { z } from 'zod'
import {
  countLinkIndexRows,
  getLinkIndexState,
  listWorkspaceLinkRows,
  pruneLinkIndexRows,
  rebuildLinkIndex,
  setLinkIndexState,
} from '@learning-hub/db/repos/link-index'
import {
  listQuarantine,
  pruneQuarantine,
  quarantineIndexRows,
} from '@learning-hub/db/repos/link-index-quarantine'
import { listStoredPages } from '@learning-hub/db/repos/pages'
import { diagnosticsActions, diagnosticsValues } from '@learning-hub/core/link-index/diagnostics'
import { resolutionCounts } from '@learning-hub/core/link-index/resolve'
import {
  INDEX_VERSION,
  changedMarker,
  changedSinceBuild,
  startupAction,
} from '@learning-hub/core/link-index/state'
import {
  contentNote,
  detectCorruption,
  planRepair,
  quarantineRows,
  recoveryNote,
} from '@learning-hub/core/link-index/recovery'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

/** The rows as the corruption check reads them: the occurrence key is what a duplicate breaks. */
function indexRows(workspaceId: string) {
  return listWorkspaceLinkRows(workspaceId, { limit: 100000 }).map((row) => ({
    workspaceId: row.workspaceId,
    pageId: row.pageId,
    targetKind: row.targetKind,
    targetId: row.targetId,
    linkType: row.linkType,
    context: row.context,
    displayText: row.displayText,
    line: row.line,
    contentHash: row.contentHash,
  }))
}

/**
 * What the corruption check found and what a repair would do (KNW-244). The check is read only: it
 * never quarantines or rebuilds, so a panel can look without changing anything.
 */
function corruptionView(workspaceId: string) {
  const rows = indexRows(workspaceId)
  const known = new Set(listStoredPages(workspaceId, true).map((page) => page.id))
  const findings = detectCorruption({
    rows,
    knownPageIds: known,
    expectedRows: null,
    foreignKeyOk: true,
  })
  const repair = planRepair(findings)
  const quarantined = listQuarantine(workspaceId)
  return {
    findings: findings.slice(0, 50),
    total: findings.length,
    repair,
    contentNote: contentNote(),
    quarantined: quarantined.length,
    rows,
  }
}

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'content.read')
  const state = getLinkIndexState(workspaceId)
  const totals = countLinkIndexRows(workspaceId)
  const avgRows = totals.pages === 0 ? 0 : Math.round((totals.rows / totals.pages) * 10) / 10
  // Pages written after the last full build, which is the staleness this build can measure (KNW-243).
  const changed = changedSinceBuild(
    listStoredPages(workspaceId).map((page) => ({ id: page.id, updatedAt: page.updatedAt })),
    state.builtAt,
  )
  return Response.json({
    corruption: corruptionView(workspaceId),
    stale: {
      changedPages: changed.count,
      oldestChangeAt: changed.oldestAt,
      builtAt: state.builtAt,
      marker: changedMarker(changed, Date.now()),
    },
    values: diagnosticsValues({
      rows: totals.rows,
      pages: totals.pages,
      avgRows,
      // This build writes the index as pages save, so there is no queue to report lag for.
      lagWrites: 0,
      lagSeconds: null,
      lastBuildAt: state.builtAt,
      lastPruneAt: null,
      failedPages: 0,
      quarantinedRows: null,
      measuredAt: Date.now(),
    }),
    state: {
      builtAt: state.builtAt,
      lastRunAt: state.lastRunAt,
      hashed: Object.keys(state.contentHashes).length,
    },
    // A stored index from another application version is a rebuild, not a wrong read (KNW-243 rule 4).
    version: {
      stored: state.indexVersion,
      current: INDEX_VERSION,
      action: startupAction(
        {
          workspaceId,
          lastWriteVersion: 0,
          indexVersion: state.indexVersion ?? INDEX_VERSION,
          rebuiltAt: state.builtAt,
          lagWrites: 0,
          lagSeconds: 0,
        },
        INDEX_VERSION,
      ),
    },
    actions: diagnosticsActions({ pages: totals.pages, orphanRows: 0 }),
    // How each row resolved (KNW-247), so the panel can show what the index actually matched.
    resolution: resolutionCounts(
      listWorkspaceLinkRows(workspaceId, { limit: 5000 }).map((row) => ({
        id: row.id,
        resolvedKind: row.resolvedKind ?? null,
        typedTarget: row.typedTarget ?? null,
      })),
    ),
  })
})

const bodySchema = z
  .object({ action: z.enum(['prune-orphans', 'rebuild-workspace', 'repair-corruption']) })
  .strict()

export const POST = withRoute(async (req: Request) => {
  // Prune, rebuild and repair change the index, so they need the manage capability, named like
  // `embeddings.manage` on the other index route. A session of the owner holds every capability; a
  // key holds only its scopes, so a read-scoped key can read the numbers and not change them.
  // requirePrincipal THROWS (it is synchronous and returns the principal); do not add an await.
  requirePrincipal(req, { capability: 'content.edit' })
  const workspaceId = pageScope(req, 'content.read')
  const input = await readJson(req, bodySchema)
  if (input.action === 'repair-corruption') {
    const view = corruptionView(workspaceId)
    if (view.total === 0) return Response.json({ repaired: 0, full: false, note: null })
    const now = Date.now()
    // The offending rows are kept before the rebuild, so the evidence survives the repair.
    const setAside = quarantineIndexRows({
      workspaceId,
      rows: quarantineRows(view.findings, view.rows, now, (key) => `q-${workspaceId}-${key}`),
    })
    pruneQuarantine({ workspaceId, now })
    const result = rebuildLinkIndex({
      workspaceId,
      pageIds: view.repair.full ? undefined : view.repair.pages,
    })
    return Response.json({
      repaired: view.repair.pages.length,
      full: view.repair.full,
      findings: view.total,
      quarantined: setAside,
      note: recoveryNote(view.repair),
      summary: result.summary,
    })
  }
  if (input.action === 'rebuild-workspace') {
    const result = rebuildLinkIndex({ workspaceId })
    return Response.json({
      progress: result.progress,
      summary: result.summary,
      changed: result.changed.length,
      // Links that stopped resolving because an alias was removed, named so they can be fixed.
      repair: result.repair,
    })
  }
  const keep = listStoredPages(workspaceId).map((page) => page.id)
  const removed = pruneLinkIndexRows({ workspaceId, keepPageIds: keep })
  setLinkIndexState({ workspaceId, lastRunAt: Date.now() })
  return Response.json({ removed })
})
