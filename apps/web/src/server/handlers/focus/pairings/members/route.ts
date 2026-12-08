/**
 * /api/focus/pairings/members - the people the caller can invite (F20).
 *
 * The invite names a member, so the picker needs names. The admin member list is not the read for
 * this: it is gated on `members.read` because it carries every member's role, address, activity and
 * invite state. This answers the narrower question a pairing asks - who is in this workspace, so I
 * can name one - and returns the member id and the display name, live seats only, minus the caller.
 * Nothing else from the member row crosses, and `NEVER_SHARED` in `privacy.ts` is about the session,
 * not about the directory a person picks from.
 */
import { listMembers, memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pairingScope } from '../_shared'

export const access = { public: false, scope: 'workspace-member', capability: 'study.state' } as const

/** GET /api/focus/pairings/members - the live members of the caller's workspace, by name. */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'study.state', allowMember: true })
  const scope = pairingScope(principal)
  const self = memberIdForActor(scope.workspaceId, principal.actorId)
  const members = listMembers(scope.workspaceId)
    .filter((member) => member.state === 'active' && member.id !== self)
    .map((member) => ({ id: member.id, name: member.displayName }))
    .sort((a, b) => a.name.localeCompare(b.name))
  return Response.json({ ok: true, members })
})
