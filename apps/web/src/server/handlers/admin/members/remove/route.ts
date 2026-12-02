/**
 * POST /api/admin/members/remove — remove a member with an explicit branch
 * for their private pages (ADX-003, spec 15.4): transfer to a named
 * recipient, archive to the workspace archive, or delete. No branch is
 * preselected (rule 1); the seat frees at removal (ENT-004 rule 6).
 */
import { z } from 'zod'
import { applyMembershipChangeToSessions, removeMember, workspaceLabel } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  memberId: z.string().trim().min(1).max(200),
  branch: z.enum(['transfer', 'archive', 'delete']).nullable(),
  transferRecipientId: z.string().trim().min(1).max(200).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  const result = removeMember(body)
  // PRM-355 rule 2: a removal ends that person's sessions in this workspace at once, and the
  // sign-out line names the workspace. Sessions bound to other workspaces stay (rule 3).
  const sessions = applyMembershipChangeToSessions({
    actorId: body.memberId,
    workspaceId: body.workspaceId,
    workspaceName: workspaceLabel(body.workspaceId) ?? body.workspaceId,
    change: 'removal',
  })
  return Response.json({
    ...result,
    sessionsRevoked: sessions.revoked.length,
    noticeKey: sessions.noticeKey,
  })
})
