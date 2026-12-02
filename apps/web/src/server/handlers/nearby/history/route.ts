/**
 * /api/nearby/history (spec 26 LSYN-030, folder 41 storage pressure rule 3).
 *
 * GET   what this device's sync history holds: counts, the oldest and newest row of each kind, how
 *       many listener cursors are held, and the last few exchanges. This is the number a person
 *       looks at when they want to know what local sync has cost them in storage.
 * POST  { action: 'prune' }  runs the retention sweep now instead of waiting for the next poll.
 *       { action: 'clear' }  forgets the history entirely, keeping synced content untouched.
 */
import { z } from 'zod'
import { syncRetentionRepo, syncSessionsRepo } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '../access'

const bodySchema = z.object({ action: z.enum(['prune', 'clear']) })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const storage = syncRetentionRepo.syncStorageReport()
  return Response.json({
    ok: true,
    storage,
    // A listener whose cursor fell below the trimmed stream is reported here, so a screen can warn
    // before the next poll discovers it.
    gaps: syncRetentionRepo.listenerGapReport(),
    recent: syncSessionsRepo.listSyncSessions({ limit: 10 }).map((row) => ({
      id: row.id,
      peerId: row.peerId,
      state: row.state,
      endedAt: row.endedAt,
      inserted: row.inserted,
      updated: row.updated,
      tombstoned: row.tombstoned,
    })),
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  const result =
    body.action === 'clear'
      ? syncRetentionRepo.clearSyncHistory()
      : (() => {
          const pruned = syncRetentionRepo.pruneSyncHistory()
          return { deletedEvents: pruned.events.deleted, deletedSessions: pruned.sessionsDeleted }
        })()
  return Response.json({
    ok: true,
    action: body.action,
    ...result,
    storage: syncRetentionRepo.syncStorageReport(),
  })
})
