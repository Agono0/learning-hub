/**
 * /api/backup/safety: the pre-restore copies a Full Replace leaves behind.
 * GET  → { snapshots: [{ id, reason, takenAt, bytes }] }, newest first.
 * POST { id, confirm: "UNDO" } → puts that snapshot back with a Full Replace. The current data is
 *   snapshotted first (reason "undo"), so an undo can itself be undone.
 * No file path is ever accepted: `id` must match the snapshot name pattern.
 */
import { z } from 'zod'
import { isSnapshotId, undoConfirmed } from '@learning-hub/core/backup-safety/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { restoreKeepingAuth } from '../keep-auth'
import { SafetyRefusal, listSafety, readSafety, takeSafety } from '../safety-store'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['backup.read', 'backup.restore'],
} as const

const NO_STORE = { 'cache-control': 'no-store' }

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'backup.read' })
  return Response.json({ snapshots: await listSafety() }, { headers: NO_STORE })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'backup.restore' })
  // readJson, not a bare body read: the cap (DEFAULT_JSON_BODY_BYTES) is applied before the JSON is
  // parsed, so an unbounded body cannot be held in memory here. The shape is judged below, where
  // the refusals name what an undo needs.
  const body = await readJson(req, z.unknown())
  const { id, confirm } = (typeof body === 'object' && body !== null ? body : {}) as {
    id?: unknown
    confirm?: unknown
  }
  if (!isSnapshotId(id))
    throw new ApiError(400, 'unknown safety copy', undefined, 'unknown_safety_copy')
  if (typeof confirm !== 'string' || !undoConfirmed(confirm)) {
    // The code is the message here on purpose: the client renders `restore_needs_undo` from its own
    // catalog, so an English sentence in this field would be a second answer that can disagree with
    // the first, and a caller reading JSON gets the same token either way.
    throw new ApiError(400, 'restore_needs_undo', undefined, 'restore_needs_undo')
  }
  const envelope = await readSafety(id)
  if (envelope === null)
    throw new ApiError(404, 'that safety copy is gone', undefined, 'safety_copy_gone')
  let safety
  try {
    safety = await takeSafety('undo')
  } catch (err) {
    if (err instanceof SafetyRefusal)
      throw new ApiError(409, err.message, undefined, 'safety_refused')
    throw err
  }
  const result = restoreKeepingAuth(envelope)
  return Response.json({ ok: true, restoredFrom: id, safety, ...result }, { headers: NO_STORE })
})
