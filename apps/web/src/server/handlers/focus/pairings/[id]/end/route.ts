/**
 * /api/focus/pairings/:id/end - the end, for both people, with the one neutral line.
 *
 * Nothing here records why it ended, and the other person is told only that it ended: `pairing.ts`
 * carries the single line, and an early end is not a fact about anybody.
 */
import { endAt } from '@learning-hub/core/focus/partner/lifecycle'
import { endPairing } from '@learning-hub/core/focus/partner/pairing'
import { applyPairingState } from '@learning-hub/db/repos/focus-pairings'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pairingFor, pairingScope } from '../../_shared'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

/** POST /api/focus/pairings/:id/end - end it for both, at the same instant. */
export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'study.state', allowMember: true })
  const scope = pairingScope(principal)
  const { id } = await ctx.params
  const row = pairingFor(id, principal, scope)
  const stored = applyPairingState(endAt(row, Date.now()), { scope })
  return Response.json({
    ok: true,
    pairingId: stored.id,
    status: stored.status,
    notice: endPairing().notice,
  })
})
