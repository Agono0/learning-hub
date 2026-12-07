/**
 * POST /api/admin/members/role — change a member's role (ADX-001 rules 4
 * and 6, spec 15.4). Never the actor's own role, never the last owner; the
 * change and its audit entry write in one transaction.
 */
import { z } from 'zod'
import { readWorkspaceAccessRevision } from '@learning-hub/db/repos/workspace-access'
import { changeMemberRole, memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
import { emitAccessChanged } from '@/server/handlers/workspace/access/events'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  memberId: z.string().trim().min(1).max(200),
  newRole: z.string().trim().min(1).max(50),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  // Changing a person's role is a member-writing act: `members.invite` is what the console's other
  // member-writing surfaces require, and no scope in the catalog grants it, so member administration
  // stays owner-session-only (#4855). Asked for after the body is parsed, the way the sibling admin
  // routes ask, so an anonymous caller is judged by its identity first.
  requirePrincipal(req, { capability: 'members.invite', workspaceId: body.workspaceId })
  // The actor is the session's, never the body's (#2901). The members screen posts no actor id, and
  // requiring one made every role change from that screen a 400; deriving it here also means a body
  // can never name somebody else as the actor. The claim check still runs, against the id the
  // session carries. A caller that still sends `actorId` is not refused: the schema strips it.
  const actorId = principal.actorId
  // The claim check names a member ROW, not an account (#3244): it resolves the id it is given
  // against `workspace_members.id` and refuses one that matches no row. The session carries the
  // account actor, so the caller's own row has to be resolved first. Handing it the account id
  // directly made every role change answer 403 `actor_mismatch`, which is what the members screen
  // would hit: its page posts the member id the principals route hands it, and this route strips
  // it in favour of the session, so nothing else supplied the row id the check needs.
  const selfMemberId = memberIdForActor(body.workspaceId, actorId)
  if (selfMemberId === null) {
    throw new ApiError(403, 'Not allowed', undefined, 'actor_mismatch')
  }
  assertMemberClaim(principal, body.workspaceId, selfMemberId)
  // Changing a role changes the workspace's people (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  const changed = changeMemberRole({ ...body, actorId })
  // PRM-102 rule 3: the revision makes every cached role stale; the event tells open tabs and
  // listeners to re-read. Best effort, so a delivery problem cannot fail the change itself.
  void emitAccessChanged(
    body.workspaceId,
    {
      memberId: changed.memberId,
      role: changed.role,
      change: 'role',
      revision: readWorkspaceAccessRevision(body.workspaceId),
    },
    new URL(req.url).hostname,
  )
  return Response.json(changed)
})
