/**
 * POST /api/admin/ownership/transfer — hand ownership to another member
 * (ADX-004, spec 15.4). One atomic action that promotes and demotes in the
 * same transaction and verifies the post-state there (rule 10); the seat
 * count does not change (rule 7).
 */
import { z } from 'zod'
import {
  memberActorId,
  memberRowForActor,
  transferOwnership,
} from '@learning-hub/db/repos/workspace-admin'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'members.role',
} as const

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  newOwnerId: z.string().trim().min(1).max(200),
  oldOwnerNewRole: z.string().trim().min(1).max(50),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  // Handing the workspace over is not a capability at all: a seat that could grant itself ownership
  // would be the defect, so this asks for `members.role` (role administration, not invitation) and
  // then the owner-row check below, which is the real gate (#4824). The capability line is here so the
  // key-route table records that a key needs something more than identity to reach this; no scope
  // grants it, and the owner row is what decides.
  requirePrincipal(req, { capability: 'members.role', workspaceId: body.workspaceId })
  // A transfer moves who owns the workspace: new hosted work (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  // And the caller must be the workspace's owner, not merely a member of it: a member row is what
  // `assertMemberClaim` proved, and an admin holding a session could otherwise hand the workspace
  // to a third person.
  const caller = memberRowForActor(body.workspaceId, principal.actorId)
  if (!caller || caller.role !== 'owner')
    throw new ApiError(403, 'Not allowed', undefined, 'not_owner')
  // A workspace must never end up with an owner row no session can assume: the target needs a
  // linked row first (invite acceptance and domain join are where that link will come from).
  if (memberActorId(body.workspaceId, body.newOwnerId) === null) {
    throw new ApiError(
      400,
      'The new owner must be linked to an account first',
      undefined,
      'new_owner_unlinked',
    )
  }
  return Response.json(transferOwnership(body))
})
