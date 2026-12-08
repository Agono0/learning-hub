/**
 * POST /api/workspaces/invites/resend — resend an invite (INV-003, spec
 * 15.14). Issues a new token and invalidates the old one (rule 1); a resend
 * after expiry issues a fresh expiry (rule 6).
 */
import { z } from 'zod'
import { resendInvite } from '@learning-hub/db/repos/workspace-admin'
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
  // Re-sending an invite is new hosted work (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  requireKeyHolds(principal, 'members.invite')
  return Response.json(resendInvite(body))
})
