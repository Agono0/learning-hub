/**
 * POST /api/admin/members/role — change a member's role (ADX-001 rules 4
 * and 6, spec 15.4). Never the actor's own role, never the last owner; the
 * change and its audit entry write in one transaction.
 */
import { z } from 'zod'
import { changeMemberRole, readWorkspaceAccessRevision } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'
import { emitAccessChanged } from '@/server/handlers/workspace/access/events'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  memberId: z.string().trim().min(1).max(200),
  newRole: z.string().trim().min(1).max(50),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  // The actor is the session's, never the body's (#2901). The members screen posts no actor id, and
  // requiring one made every role change from that screen a 400; deriving it here also means a body
  // can never name somebody else as the actor. A caller that still sends `actorId` is not refused:
  // the schema strips it.
  //
  // The check that used to sit here, `assertMemberClaim(principal, workspaceId, actorId)`, read the
  // member row keyed by the actor id, found none (an actor id is not a member id) and threw
  // `actor_mismatch` on every call. What it can actually check now that the actor comes from the
  // session is membership: the caller holds a seat in the workspace being acted in. The target's
  // side is checked below - `changeMemberRole` resolves the target with `requireMember` against the
  // same workspace and requires the `members.role` capability - so a member id from another
  // workspace cannot be reached from here.
  const actorId = principal.actorId
  requireWorkspaceMember(principal, body.workspaceId)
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
