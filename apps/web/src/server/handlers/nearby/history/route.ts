/**
 * /api/nearby/history (spec 26 LSYN-030, folder 41 storage pressure rule 3).
 *
 * GET   what this device's sync history holds: counts, the oldest and newest row of each kind, how
 *       many listener cursors are held, the last few exchanges, how much each recent day added, and
 *       how each paired device is doing. This is the number a person looks at when they want to
 *       know what local sync has cost them and whether a pair has quietly stopped working.
 * POST  { action: 'prune' }  runs the retention sweep now instead of waiting for the next poll.
 *       { action: 'clear' }  forgets the history entirely, keeping synced content untouched.
 */
import { z } from 'zod'
import * as peerHealthRepo from '@learning-hub/db/repos/peer-health'
import * as syncRetentionRepo from '@learning-hub/db/repos/sync-retention'
import * as syncSessionsRepo from '@learning-hub/db/repos/sync-sessions'
import { readJson, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { pruneHistoryNow } from '@/server/nearby/history-maintenance'
import { requireOwnerPrincipal } from '../access'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const bodySchema = z.object({ action: z.enum(['prune', 'clear']) })

export const GET = withRoute(async (req: Request) => {
  requireOwnerPrincipal(req, { capability: 'content.read' })
  const storage = syncRetentionRepo.syncStorageReport()
  return Response.json({
    ok: true,
    storage,
    // A listener whose cursor fell below the trimmed stream is reported here, so a screen can warn
    // before the next poll discovers it.
    gaps: syncRetentionRepo.listenerGapReport(),
    activity: syncRetentionRepo.syncActivitySeries({ days: 14 }),
    peerHealth: peerHealthRepo.peerHealthReport(),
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
  const principal = requireSessionOnly(req, {
    capability: 'content.edit',
    message: 'Changing sync history requires a signed-in session',
  })
  const body = await readJson(req, bodySchema)
  // The prune is a retention sweep, so it asks the same question the automatic one asks (#6371): a
  // workspace under a legal hold refuses it rather than deleting. `clear` is the person asking to
  // forget this device's history, which is their own action rather than a clock, so it is not gated.
  const result =
    body.action === 'clear'
      ? syncRetentionRepo.clearSyncHistory()
      : pruneHistoryNow({ workspaceId: principal.workspaceId })
  return Response.json({
    ok: true,
    action: body.action,
    ...result,
    storage: syncRetentionRepo.syncStorageReport(),
  })
})
