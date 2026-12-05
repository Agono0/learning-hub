/**
 * POST /api/admin/members/role — change a member's role (ADX-001 rules 4
 * and 6, spec 15.4). Never the actor's own role, never the last owner; the
 * change and its audit entry write in one transaction.
 */
import { z } from 'zod'
import { readWorkspaceAccessRevision } from '@learning-hub/db/repos/workspace-access'
import { changeMemberRole } from '@learning-hub/db/repos/workspace-admin'
import { readJson, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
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
  // can never name somebody else as the actor. The claim check still runs, against the id the
  // session carries. A caller that still sends `actorId` is not refused: the schema strips it.
  const actorId = principal.actorId
  assertMemberClaim(principal, body.workspaceId, actorId)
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
