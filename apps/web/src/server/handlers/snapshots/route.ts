/**
 * The kept cleaned source of a capture (SNAP-1, spec 17.09 CNV-008).
 *
 * GET  /api/snapshots?workspaceId=              the opt-in, how long a snapshot is kept, and every
 *                                               snapshot still held with its countdown
 * GET  /api/snapshots?workspaceId=&captureId=   the stored source itself, as text
 * POST /api/snapshots  { action: 'set-keep' | 'delete' | 'purge' }
 *
 * Why this route exists. `core/convert/snapshot.ts` had the policy and nothing to apply it to: no
 * column, no expiry, no job. This route is the surface the decision asks for - the opt-in row that
 * explains what is stored and for how long, the countdown in days, the delete-now button, and the
 * retention run that purges at thirty days and writes an audit row for each snapshot it deletes.
 *
 * The stored source is returned as `text/plain` in a JSON string and never as HTML: the page a
 * person captured is untrusted content (rule 11), so the client renders it in a plain-text block.
 *
 * `purge` is the job. This tree has no scheduler of its own, so the run is a route the headless host
 * or the daily digest run calls; it is idempotent, so calling it hourly deletes nothing extra.
 */
import { z } from 'zod'
import {
  SNAPSHOT_DEFAULT_KEEP_SOURCE,
  SNAPSHOT_SETTING_EXPLAINER,
  snapshotRetentionDays,
} from '@learning-hub/core/convert/snapshot-retention'
import {
  deleteCaptureSnapshot,
  getCaptureSnapshotSetting,
  listCaptureSnapshots,
  purgeExpiredCaptureSnapshots,
  readCaptureSnapshot,
  setCaptureSnapshotSetting,
} from '@learning-hub/db/repos/capture-snapshot'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['capture.organize', 'capture.read'],
} as const

const querySchema = z
  .object({
    workspaceId: z.string().min(1).max(64).optional(),
    captureId: z.coerce.number().int().positive().optional(),
  })
  .strict()

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('set-keep'), keepSource: z.boolean() }).strict(),
  z.object({ action: z.literal('delete'), captureId: z.number().int().positive() }).strict(),
  z.object({ action: z.literal('purge') }).strict(),
])

function workspaceOf(req: Request) {
  const principal = requirePrincipal(req, { capability: 'capture.read', allowMember: true })
  const query = readQuery(req, querySchema)
  // The workspace id comes from the query, so it is the caller's claim and not the key's pin. A key
  // pinned to one workspace would otherwise read and write another one's snapshot settings.
  if (query.workspaceId) requireWorkspaceMember(principal, query.workspaceId)
  // With no workspace named, a key answers for the workspace it was minted for and a session for the
  // device's own ('local'). The pin is not a claim to prove, it is what the caller is.
  return { principal, query, workspaceId: query.workspaceId ?? principal.workspaceId ?? 'local' }
}

export const GET = withRoute(async (req: Request) => {
  const { query, workspaceId } = workspaceOf(req)
  const now = new Date().toISOString()

  if (query.captureId !== undefined) {
    const snapshot = readCaptureSnapshot({ captureId: query.captureId, workspaceId, now })
    if (snapshot === null) {
      throw new ApiError(
        404,
        'No cleaned source is kept for this capture',
        undefined,
        'capture.snapshot.gone',
      )
    }
    return Response.json({
      captureId: query.captureId,
      source: snapshot.html,
      expiresAt: snapshot.expiresAt,
      daysLeft: snapshot.daysLeft,
      bytes: snapshot.bytes,
    })
  }

  const setting = getCaptureSnapshotSetting(workspaceId)
  const items = listCaptureSnapshots(workspaceId, now)
  return Response.json({
    workspaceId,
    setting,
    // Off by default, and the payload says which default it is so the screen cannot invent one.
    defaultKeepSource: SNAPSHOT_DEFAULT_KEEP_SOURCE,
    explainerKey: SNAPSHOT_SETTING_EXPLAINER,
    retentionDays: snapshotRetentionDays(),
    items,
    // The count of what is held, in bytes, so "what is stored" has a number beside it.
    totalBytes: items.reduce((sum, item) => sum + item.snapshotBytes, 0),
  })
})

export const POST = withRoute(async (req: Request) => {
  // Deleting and purging are organizing the captures the workspace holds, not reading them.
  requirePrincipal(req, { capability: 'capture.organize', allowMember: true })
  const { principal, workspaceId } = workspaceOf(req)
  const input = await readJson(req, bodySchema)
  const now = new Date().toISOString()

  if (input.action === 'set-keep') {
    const setting = setCaptureSnapshotSetting({
      workspaceId,
      keepSource: input.keepSource,
      actorId: principal.actorId,
      now,
    })
    return Response.json({ ok: true, setting })
  }

  if (input.action === 'delete') {
    const deleted = deleteCaptureSnapshot({
      captureId: input.captureId,
      workspaceId,
      actor: principal.actorId,
      reason: 'person',
      now,
    })
    if (!deleted.deleted) {
      throw new ApiError(
        404,
        'No cleaned source is kept for this capture',
        undefined,
        'capture.snapshot.gone',
      )
    }
    return Response.json({ ok: true, deleted: true, bytes: deleted.bytes })
  }

  const purged = purgeExpiredCaptureSnapshots({ now, workspaceId })
  return Response.json({ ok: true, ...purged })
})
