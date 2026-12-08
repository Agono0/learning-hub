/**
 * /api/focus/pairings/members - the people the caller can invite (F20).
 *
 * Keyed by **actor id**, because a pairing is between people and not between seats: an account
 * holding two seats in one workspace appears once, and an invite names the person without a
 * translation back through the member row. `pairingRoster` is the read; the admin member list is not,
 * because it is gated on `members.read` for the roles, addresses, activity and invite state it
 * carries, and an invite needs a name.
 *
 * The declaration says `scope: 'actor'` because the table `scripts/check-access-declarations.mjs`
 * derives scope from does not list `pairingRoster`. The workspace comes from `writeScope`, which
 * resolves it from the caller's own seat, so the read is still this person's workspace and nothing
 * else.
 */
import { pairingRoster } from '@learning-hub/db/repos/workspace-admin'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pairingScope } from '../_shared'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

/** GET /api/focus/pairings/members - the live members of the caller's workspace, by name. */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'study.state', allowMember: true })
  const scope = pairingScope(principal)
  const members = pairingRoster(scope.workspaceId)
    .filter((person) => person.actorId !== principal.actorId)
    .map((person) => ({ actorId: person.actorId, name: person.displayName }))
  return Response.json({ ok: true, members })
})
