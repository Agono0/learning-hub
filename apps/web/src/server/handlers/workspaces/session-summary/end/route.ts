/**
 * POST /api/workspaces/session-summary/end?workspaceId= — end every active session a member holds
 * (DVC-003 rules 1, 3, 4 and 5), from the admin console.
 *
 * Owner and admin only, and the check is here in the route rather than only in the panel: a hidden
 * button is not a gate. `endMemberSessions` checks the caller's own seat again, from the member
 * row in this workspace, so a caller that reached this by any other path is refused as well.
 *
 * A reason is required and the rules stay in `adminEndMemberSessions` in core: never the last
 * owner, the audit record, and the line the member is emailed. The response says how many
 * sessions ended and for whom, so the console can report what it did in the same surface.
 */
import { z } from 'zod'
import { endMemberSessions } from '@learning-hub/db/repos/auth-sessions'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'session.manage',
} as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })
const bodySchema = z
  .object({
    memberId: z.string().trim().min(1).max(200),
    reason: z.string().trim().min(1).max(300),
  })
  .strict()

export const POST = withRoute(async (req: Request) => {
  /* Anonymous first, for the same reason as the GET: a validation error is not a refusal. */
  // Ending a member's sessions is an administrative action; a key never holds `session.manage`.
  const principal = requirePrincipal(req, { allowMember: true, capability: 'session.manage' })
  const q = readQuery(req, querySchema)
  requirePrincipal(req, { allowMember: true, workspaceId: q.workspaceId })
  requireWorkspaceMember(principal, q.workspaceId)
  const input = await readJson(req, bodySchema)
  const outcome = endMemberSessions({
    workspaceId: q.workspaceId,
    adminActorId: principal.actorId,
    memberId: input.memberId,
    reason: input.reason,
  })
  if (!outcome.ok) {
    if (outcome.refusal === 'not_admin') {
      throw new ApiError(403, outcome.message, undefined, 'not_admin')
    }
    if (outcome.refusal === 'unknown_member') {
      throw new ApiError(404, outcome.message, undefined, 'unknown_member')
    }
    throw new ApiError(409, outcome.message, undefined, outcome.refusal)
  }
  return Response.json(
    { memberId: input.memberId, displayName: outcome.displayName, endedCount: outcome.endedCount },
    { headers: { 'cache-control': 'no-store' } },
  )
})
