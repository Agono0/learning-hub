/**
 * POST /api/workspaces/invites/extend — push one invite's expiry by seven
 * days, once (PRM-024 rule 3). An expired invite cannot be extended; it is
 * revoked and reissued (rule 4).
 */
import { z } from 'zod'
import { extendInvite } from '@learning-hub/db/repos/workspace-admin'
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
  // `extendInvite` checks the capability against the member the body names and writes the audit row
  // from it, so the body has to be the caller's own member: the same claim the resend route makes.
  // Without it the record of who extended an invite is whatever the client sent.
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  // Extending an invite is new hosted work (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  requireKeyHolds(principal, 'members.invite')
  return Response.json(extendInvite(body))
})
