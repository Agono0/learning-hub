/**
 * /api/focus/pairings/:id - the pairing's own record, for one of its two people (spec 08 file 36,
 * AMB-3400, F20).
 *
 * The poll frame carries three facts and no name, and it stays that way: `privacy.ts` fixes
 * `running`, `ended` and `plannedEndMs`, and a fourth fact there would be a disclosure to the other
 * side rather than a fact about the pairing. A name on the frame would also be the wrong shape - the
 * frame answers "are we running", and a name is not an answer to that.
 *
 * What a person may read instead is the invitation they already received: who sent it, and what state
 * it is in. That is their own record, not the other side's, and `pairingFor` refuses anyone who is not
 * one of the two people with the same 404 a missing id gets, so an id that is not yours and an id that
 * does not exist look identical from outside.
 *
 * `invitedBy` is an actor id, the same id space the roster answers in, so the surface joins it to the
 * list it already fetches rather than translating between two spellings of one person.
 */
import { applyPairingState } from '@learning-hub/db/repos/focus-pairings'
import { expireIfStale } from '@learning-hub/core/focus/partner/lifecycle'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pairingFor, pairingScope } from '../_shared'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

/** GET /api/focus/pairings/:id - the invite this person is part of, and who the other side is. */
export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'study.state', allowMember: true })
  const scope = pairingScope(principal)
  const { id } = await ctx.params
  const row = pairingFor(id, principal, scope)
  // An invite nobody answers is closed by the clock on this read as well as on the poll, so the two
  // surfaces cannot disagree about whether it is still open.
  const closed = expireIfStale(row, Date.now())
  const stored = closed.status === row.status ? row : applyPairingState(closed, { scope })
  const peerActorId = stored.invitedBy === principal.actorId ? stored.invited : stored.invitedBy
  return Response.json({
    ok: true,
    pairing: {
      pairingId: stored.id,
      status: stored.status,
      invitedBy: stored.invitedBy,
      peerActorId,
      startsAtMs: stored.startsAtMs,
    },
  })
})
