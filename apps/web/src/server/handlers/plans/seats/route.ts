/**
 * GET /api/plans/seats — the billable seat count (ENT-004, spec 15.2).
 *
 * The count comes from the one counting function (rule 1) and every response
 * stores a snapshot with the breakdown behind it, so the count and the
 * breakdown can never disagree later (rule 8).
 *
 * The app has no membership table yet (membership is the ADM/PRM surface),
 * so the only subject is the local owner. The route says so in `scope`
 * instead of pretending a workspace roster exists.
 */
import { snapshotSeats } from '@learning-hub/db/repos/plans-usage'
import { countSeats, type SeatSubject } from '@learning-hub/core/plans'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const subjects: SeatSubject[] = [
    {
      id: 'local-user',
      role: 'owner',
      guest: false,
      inviteAccepted: true,
      suspended: false,
      removed: false,
    },
  ]
  const result = countSeats(subjects)
  const takenAt = new Date().toISOString()
  snapshotSeats({ count: result.count, breakdown: result.breakdown, takenAt })
  return Response.json({
    count: result.count,
    breakdown: result.breakdown,
    takenAt,
    scope: 'local-owner-only',
    note: 'no membership table exists yet; the count covers the local owner and is re-based when membership lands',
  })
})
