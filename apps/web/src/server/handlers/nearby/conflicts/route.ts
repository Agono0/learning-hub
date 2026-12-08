/**
 * /api/nearby/conflicts (spec 26 LSYN-033).
 *
 * A merge surfaces a conflict when both devices changed the same prose field inside the window. That
 * used to be a toast and nothing else; this is where the record lives afterwards, so a person can
 * see what disagreed, which side the merge took, and settle it.
 *
 * GET   unresolved conflicts, newest first, plus a summary. `?all=1` includes settled ones.
 * POST  { id, resolution } settles one: `keep_local`, `keep_remote` or `kept_both`. Settling twice
 *       keeps the first answer; a resolution that is not one of the three is a client error.
 */
import { z } from 'zod'
import * as syncConflictsRepo from '@learning-hub/db/repos/sync-conflicts'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireOwnerPrincipal } from '../access'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const resolveSchema = z.object({
  id: z.string().min(1).max(400),
  resolution: z.enum(['keep_local', 'keep_remote', 'kept_both']),
})

function present(rows: ReturnType<typeof syncConflictsRepo.listSyncConflicts>) {
  return rows.map((row) => ({
    id: row.id,
    sessionId: row.sessionId,
    peerId: row.peerId,
    subjectTable: row.subjectTable,
    subjectId: row.subjectId,
    field: row.field,
    winner: row.winner,
    localValue: row.localValue,
    remoteValue: row.remoteValue,
    createdAt: row.createdAt,
    resolvedAt: row.resolvedAt,
    resolution: row.resolution,
  }))
}

export const GET = withRoute(async (req: Request) => {
  requireOwnerPrincipal(req, { capability: 'content.read' })
  const all = new URL(req.url).searchParams.get('all') === '1'
  const rows = syncConflictsRepo.listSyncConflicts({ unresolvedOnly: !all })
  return Response.json({
    ok: true,
    conflicts: present(rows),
    summary: syncConflictsRepo.syncConflictSummary(),
  })
})

export const POST = withRoute(async (req: Request) => {
  requireOwnerPrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, resolveSchema)
  const row = syncConflictsRepo.resolveSyncConflict(body.id, body.resolution)
  if (!row) throw new ApiError(404, 'no such conflict')
  return Response.json({
    ok: true,
    conflict: present([row])[0],
    summary: syncConflictsRepo.syncConflictSummary(),
  })
})
