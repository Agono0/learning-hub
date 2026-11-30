/**
 * Link index diagnostics (spec 05 KNW-249, KNW-250).
 *
 * GET  /api/link-index/diagnostics?workspaceId=
 *   The numbers the diagnostics page shows, labelled by the core key list so the screen and the
 *   printed sheet agree, plus the actions this build offers.
 * POST /api/link-index/diagnostics?workspaceId=  { action: 'prune-orphans' | 'rebuild-workspace' }
 *   Pruning removes rows whose page is gone and answers how many. Rebuild is named by the core but
 *   not implemented here, so it answers 409 instead of pretending.
 */
import { z } from 'zod'
import {
  countLinkIndexRows,
  getLinkIndexState,
  listStoredPages,
  pruneLinkIndexRows,
  setLinkIndexState,
} from '@learning-hub/db'
import { diagnosticsActions, diagnosticsValues } from '@learning-hub/core/link-index/diagnostics'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { pageScope } from '../../pages/_collab'

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req)
  const state = getLinkIndexState(workspaceId)
  const totals = countLinkIndexRows(workspaceId)
  const avgRows = totals.pages === 0 ? 0 : Math.round((totals.rows / totals.pages) * 10) / 10
  return Response.json({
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
    actions: diagnosticsActions({ pages: totals.pages, orphanRows: 0 }),
  })
})

const bodySchema = z.object({ action: z.enum(['prune-orphans', 'rebuild-workspace']) }).strict()

export const POST = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req)
  const input = await readJson(req, bodySchema)
  if (input.action !== 'prune-orphans') {
    throw new ApiError(409, 'That action is not available in this build', {
      messageId: 'diagnostics.action-unavailable',
    })
  }
  const keep = listStoredPages(workspaceId).map((page) => page.id)
  const removed = pruneLinkIndexRows({ workspaceId, keepPageIds: keep })
  setLinkIndexState({ workspaceId, lastRunAt: Date.now() })
  return Response.json({ removed })
})
