/**
 * POST /api/admin/members/remove — remove a member with an explicit branch
 * for their private pages (ADX-003, spec 15.4): transfer to a named
 * recipient, archive to the workspace archive, or delete. No branch is
 * preselected (rule 1); the seat frees at removal (ENT-004 rule 6).
 */
import { z } from 'zod'
import {
  applyMembershipChangeToSessions,
  workspaceLabel,
} from '@learning-hub/db/repos/auth-sessions'
import { readWorkspaceAccessRevision } from '@learning-hub/db/repos/workspace-access'
import { memberIdForActor, removeMember } from '@learning-hub/db/repos/workspace-admin'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
import { emitAccessChanged } from '@/server/handlers/workspace/access/events'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'members.remove',
} as const

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  memberId: z.string().trim().min(1).max(200),
  branch: z.enum(['transfer', 'archive', 'delete']).nullable(),
  transferRecipientId: z.string().trim().min(1).max(200).optional(),
  /** PRM-103: the principal that takes over the member's content, whatever the branch. */
  reassignTo: z.string().trim().min(1).max(200).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  // Removing a person asks for `members.remove`, the capability named for the act. It asked for
  // `members.invite` before, which said a caller trusted to invite someone is trusted to remove
  // them. No scope in the catalog grants either, so member administration stays owner-session-only
  // (#4813) whichever name it asks. Asked for after the body is parsed, the way the sibling admin
  // routes ask, so an anonymous caller is judged by its identity first.
  requirePrincipal(req, { capability: 'members.remove', workspaceId: body.workspaceId })
  // The actor comes from the session, not the body (#2901): the members screen sends no actor id and
  // every removal from it was a 400. See the role route for the same change and why it is safe.
  const actorId = principal.actorId
  // Same shape as the role route: the claim check resolves a member ROW id, so the session's
  // account actor is resolved to the caller's own row before it is handed over (#3244).
  const selfMemberId = memberIdForActor(body.workspaceId, actorId)
  if (selfMemberId === null) {
    throw new ApiError(403, 'Not allowed', undefined, 'actor_mismatch')
  }
  assertMemberClaim(principal, body.workspaceId, selfMemberId)
  // Removing a member is a change to the workspace's people (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  if (body.reassignTo === body.memberId) {
    throw new ApiError(400, 'content cannot be reassigned to the member being removed')
  }
  const result = removeMember({ ...body, actorId })
  // PRM-355 rule 2: a removal ends that person's sessions in this workspace at once, and the
  // sign-out line names the workspace. Sessions bound to other workspaces stay (rule 3).
  const sessions = applyMembershipChangeToSessions({
    actorId: body.memberId,
    workspaceId: body.workspaceId,
    workspaceName: workspaceLabel(body.workspaceId) ?? body.workspaceId,
    change: 'removal',
  })
  // PRM-102 rules 3 and 4: the removal already bumped the revision and revoked the sessions;
  // the event is what makes an open tab re-read and land on the refused state.
  void emitAccessChanged(
    body.workspaceId,
    {
      memberId: body.memberId,
      role: null,
      change: 'removed',
      revision: readWorkspaceAccessRevision(body.workspaceId),
    },
    new URL(req.url).hostname,
  )
  return Response.json({
    ...result,
    sessionsRevoked: sessions.revoked.length,
    noticeKey: sessions.noticeKey,
  })
})
