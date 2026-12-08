/**
 * /api/focus/pairings/:id/confirm - one person confirms, and the second confirmation names the
 * shared start instant.
 *
 * The instant comes back from here rather than from either device's clock. That is the one thing
 * `lifecycle.ts` decides for itself, and it is what the decision says short polling would otherwise
 * break: two devices counting down to the same moment, instead of each to its own.
 */
import { acceptInvite, expireIfStale } from '@learning-hub/core/focus/partner/lifecycle'
import { applyPairingState } from '@learning-hub/db/repos/focus-pairings'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pairingFor, pairingScope } from '../../_shared'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

const REFUSALS = {
  expired: 'That invite expired',
  'not-invited': 'No such pairing',
  'already-finished': 'That pairing already finished',
} as const

/** POST /api/focus/pairings/:id/confirm - record one person's confirmation. */
export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'study.state', allowMember: true })
  const scope = pairingScope(principal)
  const { id } = await ctx.params
  const row = pairingFor(id, principal, scope)
  const now = Date.now()
  const result = acceptInvite(row, principal.actorId, now)
  if (!result.ok) {
    // A confirm refused on the clock still marks the row, so the next poll answers `expired`
    // instead of offering an invite that is already over.
    if (result.reason === 'expired') applyPairingState(expireIfStale(row, now), { scope })
    throw new ApiError(
      result.reason === 'not-invited' ? 404 : 409,
      REFUSALS[result.reason],
      undefined,
      result.reason,
    )
  }
  const stored = applyPairingState(result.row, { scope })
  return Response.json({
    ok: true,
    pairingId: stored.id,
    status: stored.status,
    startsAtMs: stored.startsAtMs,
    countdownSeconds: result.countdownSeconds,
  })
})
