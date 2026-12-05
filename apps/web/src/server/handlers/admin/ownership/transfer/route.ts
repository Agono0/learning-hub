/**
 * POST /api/admin/ownership/transfer — hand ownership to another member
 * (ADX-004, spec 15.4). One atomic action that promotes and demotes in the
 * same transaction and verifies the post-state there (rule 10); the seat
 * count does not change (rule 7).
 */
import { z } from 'zod'
import { memberActorId, transferOwnership } from '@learning-hub/db/repos/workspace-admin'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'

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
