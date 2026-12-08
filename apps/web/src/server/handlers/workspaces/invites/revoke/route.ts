/**
 * POST /api/workspaces/invites/revoke — revoke an invite (INV-003, spec
 * 15.14). The link fails with a stated reason from this moment and the seat
 * frees immediately (rules 3 and 4). Removing someone who already accepted
 * is the member removal flow (rule 5).
 */
import { z } from 'zod'
import { revokeInvite } from '@learning-hub/db/repos/workspace-admin'
import { readJson, withRoute } from '@/lib/api'
import { assertMemberClaim, requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'members.invite',
} as const

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  inviteId: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  // Revoking an invite changes the workspace's pending people (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  requireKeyHolds(principal, 'members.invite')
  return Response.json(revokeInvite(body))
})
