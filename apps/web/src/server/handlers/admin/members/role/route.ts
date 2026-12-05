/**
 * POST /api/admin/members/role — change a member's role (ADX-001 rules 4
 * and 6, spec 15.4). Never the actor's own role, never the last owner; the
 * change and its audit entry write in one transaction.
 */
import { z } from 'zod'
import { changeMemberRole, memberIdForActor, readWorkspaceAccessRevision } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
import { emitAccessChanged } from '@/server/handlers/workspace/access/events'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  /**
   * Legacy: the acting member row. The session decides who is acting now, and a client that still
   * sends this keeps working because it is checked against the session when present. Drop it once
   * no client sends it.
   */
  actorId: z.string().trim().min(1).max(200).optional(),
  memberId: z.string().trim().min(1).max(200),
  newRole: z.string().trim().min(1).max(50),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  // The acting member comes from the session, never from the body. A body field the client has to
  // fill in is one it can fill in wrongly, and `selfMemberId ?? ''` sent an empty string that the
  // schema refused as a 400 the screen then reported as a permission limit.
  const actorId =
    body.actorId ?? memberIdForActor(body.workspaceId, principal.actorId) ?? principal.actorId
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
