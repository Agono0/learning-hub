/**
 * Restore points for one workspace (WRS-001 to WRS-003, spec 15.22).
 *
 * GET  /api/admin/restore-points?workspaceId= — the newest point, its age and outcome, and what a
 *      restore of it would undo, in numbers, before anything happens.
 * POST /api/admin/restore-points — `{ action: 'snapshot' }` takes a point now;
 *      `{ action: 'restore', pointId, typedName }` restores one behind the typed workspace name.
 *
 * The rules are core's (`snapshotRow`, `blastRadius`, `restoreWorkspace`, `snapshotsAfterRestore`).
 * This handler does the file work and the row writes; it never decides what a restore may touch.
 * A point is a workspace archive: the same pages and links the export writes, so what comes back
 * is what went out. A restore merges: it adds the pages the point holds and deletes nothing, which
 * is why the blast radius counts creations and says so.
 */
import { z } from 'zod'
import { getDb, type LearningHubDB } from '@learning-hub/db/client'
import { withTransaction } from '@learning-hub/db/transaction'
import { markBackupRestored } from '@learning-hub/db/repos/backup-schedule'
import { storedLinkGraph } from '@learning-hub/db/repos/page-graph'
import { createStoredPage, getStoredPage, listStoredPages } from '@learning-hub/db/repos/pages'
import { purgedTitleMatches } from '@learning-hub/db/restore-purges'
import { writeAudit } from '@learning-hub/db/repos/workspace-admin'
import {
  buildWorkspaceArchive,
  pagePath,
  planWorkspaceRestore,
} from '@learning-hub/core/pages/index'
import {
  blastRadius,
  restoreWorkspace,
  snapshotsAfterRestore,
  type BlastRadius,
} from '@learning-hub/core/admin/restore'
import {
  SNAPSHOT_EXCLUDED_NOTE,
  SNAPSHOT_TABLES,
  snapshotRow,
  type Snapshot,
  type SnapshotRow,
} from '@learning-hub/core/admin/snapshots'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { workspaceNameOf } from '@/server/admin-console'
import { appDataDir, nodeFs, nodePath } from '../../../backup-shared'
import { pageAction, requireWorkspaceOwner } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['backup.read', 'backup.restore'],
} as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

const bodySchema = z.discriminatedUnion('action', [
  z
    .object({ workspaceId: z.string().trim().min(1).max(200), action: z.literal('snapshot') })
    .strict(),
  z
    .object({
      workspaceId: z.string().trim().min(1).max(200),
      action: z.literal('restore'),
      pointId: z.string().trim().min(1).max(120),
      typedName: z.string().max(200),
    })
    .strict(),
])

/** Where this workspace's points live: one directory per workspace under the app's data dir. */
async function pointsDir(workspaceId: string): Promise<string> {
  const path = await nodePath()
  return path.join(await appDataDir(), 'workspace-restore-points', workspaceId)
}

/** A point's id is its timestamp, so two points sort without reading their contents. */
function pointId(now: Date): string {
  return now.toISOString().replace(/[:.]/g, '-')
}

interface PointFile {
  id: string
  takenAt: string
  bytes: number
  path: string
}

async function listPoints(workspaceId: string): Promise<PointFile[]> {
  const { readdir, stat } = await nodeFs()
  const path = await nodePath()
  const dir = await pointsDir(workspaceId)
  let names: string[]
  try {
    names = await readdir(dir)
  } catch {
    return []
  }
  const points: PointFile[] = []
  for (const name of names) {
    if (!name.endsWith('.zip')) continue
    const full = path.join(dir, name)
    const info = await stat(full)
    points.push({
      id: name.slice(0, -4),
      takenAt: new Date(info.mtimeMs).toISOString(),
      bytes: info.size,
      path: full,
    })
  }
  return points.sort((a, b) => (a.takenAt < b.takenAt ? 1 : a.takenAt > b.takenAt ? -1 : 0))
}

/** The archive this workspace's pages make right now, using the export's own builder. */
function buildArchive(workspaceId: string): { bytes: Uint8Array; pages: number } {
  const all = listStoredPages(workspaceId)
  const taken = new Set<string>()
  const documents = all.map((page) => {
    const stored = getStoredPage(page.id, workspaceId)
    return { path: pagePath(page.title, page.id, taken), markdown: stored.markdown ?? '' }
  })
  const structure = {
    workspaceId,
    pages: all.map((page) => ({
      id: page.id,
      parentId: page.parentId,
      title: page.title,
      position: page.position,
      icon: page.icon,
    })),
    links: storedLinkGraph(workspaceId, undefined, undefined),
  }
  const built = buildWorkspaceArchive({
    appVersion: 'learning-hub',
    schemaVersion: 1,
    now: Date.now(),
    scope: { kind: 'workspace', id: workspaceId },
    pages: documents,
    structure,
  })
  return { bytes: built.bytes, pages: built.manifest.pages }
}

function asSnapshot(point: PointFile): Snapshot {
  return {
    id: point.id,
    takenAt: point.takenAt,
    bytes: point.bytes,
    outcome: 'succeeded',
    failureReason: null,
  }
}

/** WRS-002 rule 1: the numbers, from the point's own manifest and the workspace as it stands. */
async function blastRadiusFor(
  workspaceId: string,
  point: PointFile,
): Promise<{ radius: BlastRadius; pages: number }> {
  const { readFile } = await nodeFs()
  const bytes = Uint8Array.from(await readFile(point.path))
  const plan = planWorkspaceRestore(bytes)
  const existing = new Set(listStoredPages(workspaceId).map((page) => page.title))
  const incoming = plan.ok ? plan.pages : []
  const created = incoming.filter((page) => !existing.has(page.title)).length
  return {
    pages: incoming.length,
    radius: blastRadius({
      snapshotAt: point.takenAt,
      createdSince: created,
      editedSince: 0,
      deletedSince: 0,
    }),
  }
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'backup.read' })
  const { workspaceId } = readQuery(req, querySchema)
  requireWorkspaceOwner(req, workspaceId)
  const points = await listPoints(workspaceId)
  const snapshots = points.map(asSnapshot)
  const row: SnapshotRow = snapshotRow(snapshots, new Date().toISOString())
  const newest = points[0]
  return Response.json({
    workspaceId,
    workspaceName: workspaceNameOf(workspaceId),
    row,
    points: points.map((point) => ({ id: point.id, takenAt: point.takenAt, bytes: point.bytes })),
    blastRadius: newest ? await blastRadiusFor(workspaceId, newest) : null,
    keptAfterRestore: newest
      ? snapshotsAfterRestore(
          points.map((point) => ({ id: point.id, takenAt: point.takenAt })),
          newest.takenAt,
        )
      : null,
    captures: SNAPSHOT_TABLES,
    excluded: SNAPSHOT_EXCLUDED_NOTE,
    downloadable: false,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'backup.restore' })
  const body = await readJson(req, bodySchema)
  requireWorkspaceOwner(req, body.workspaceId)
  const { writeFile, mkdir } = await nodeFs()
  const path = await nodePath()
  const dir = await pointsDir(body.workspaceId)
  await mkdir(dir, { recursive: true })

  if (body.action === 'snapshot') {
    // A workspace with no page-workspace row makes the page read throw a PageError; as a 404 it
    // matches the page routes, as an unmapped throw it was a 500 for the owner (#4978).
    const built = await pageAction(() => buildArchive(body.workspaceId))
    const id = pointId(new Date())
    await writeFile(path.join(dir, `${id}.zip`), built.bytes)
    const points = await listPoints(body.workspaceId)
    return Response.json({
      taken: { id, pages: built.pages },
      row: snapshotRow(points.map(asSnapshot), new Date().toISOString()),
    })
  }

  // A restore needs the point named, and the point has to be one this workspace actually holds.
  const points = await listPoints(body.workspaceId)
  const point = points.find((candidate) => candidate.id === body.pointId)
  if (!point) throw new ApiError(404, 'That restore point is not here', undefined, 'no_point')
  const { readFile } = await nodeFs()
  const bytes = Uint8Array.from(await readFile(point.path))
  const plan = planWorkspaceRestore(bytes)
  if (!plan.ok) {
    throw new ApiError(
      409,
      `This point cannot be restored: ${plan.reason}`,
      undefined,
      'unverifiable',
    )
  }
  const before = await pageAction(() => listStoredPages(body.workspaceId)).then(
    (pages) => pages.length,
  )
  // The gate runs before a single page is written: a wrong name restores nothing (WRS-002 rule 2).
  const decision = restoreWorkspace({
    actorId: principal.actorId,
    workspaceName: workspaceNameOf(body.workspaceId),
    typedName: body.typedName,
    snapshotAt: point.takenAt,
    beforeCount: before,
    transactionSucceeded: true,
    afterCount: before + plan.pages.length,
  })
  if (!decision.ok) throw new ApiError(400, decision.reason, undefined, 'refused')

  // One transaction, so a failed restore leaves the workspace exactly as it was (rule 3), and the
  // permanent record is written inside it (rule 5).
  const created = withTransaction((tx) => {
    // drizzle types a transaction handle without the `$client` that LearningHubDB carries, though
    // the helpers below run the same session either way; packages/db narrows it the same way at
    // every repo boundary (215 sites), so this is the one place this route needs the same line.
    const handle = tx as unknown as LearningHubDB
    const ids = plan.pages.map(
      (page) =>
        createStoredPage(
          { workspaceId: body.workspaceId, title: page.title, markdown: page.markdown },
          handle,
        ).id,
    )
    writeAudit(handle, {
      workspaceId: body.workspaceId,
      actor: principal.actorId,
      action: decision.audit.action,
      target: body.pointId,
      oldValue: decision.audit.before,
      newValue: decision.audit.after,
      at: new Date().toISOString(),
    })
    return ids
  })
  // A restore restarts the backup reminder timer: this is the newest healthy point now.
  markBackupRestored(body.workspaceId, Date.now())
  // New ids, so a purged page can only be reported, never recognised (#6092). See the workspace
  // archive restore: reported, never enforced.
  const purgedTitles = purgedTitleMatches(
    body.workspaceId,
    plan.pages.map((page) => page.title),
  )
  return Response.json({
    restoredTo: decision.restoredTo,
    created: created.length,
    titles: plan.pages.map((page) => page.title),
    purgedTitles,
    audit: decision.audit,
    memberBanner: decision.memberBanner,
    keptAfterRestore: snapshotsAfterRestore(
      points.map((candidate) => ({ id: candidate.id, takenAt: candidate.takenAt })),
      point.takenAt,
    ),
  })
})
