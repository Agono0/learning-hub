/**
 * GET /api/admin/invite-mail?workspaceId= — the delivery state of each open invitation's mail
 * (WS-2, MLG-001 to MLG-003): the state the mail system reported, the send count, and only the
 * actions that state allows.
 *
 * POST /api/admin/invite-mail — resend one invitation's mail. The resend goes through the existing
 * invite resend (INV-003: a new token, the old one dead), then starts a fresh state line and counts
 * the send. A complaint is refused by the core rule, not here.
 */
import { z } from 'zod'
import { memberIdForActor, resendInvite } from '@learning-hub/db/repos/workspace-admin'
import * as inviteMailRepo from '@learning-hub/db/repos/invite-mail'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { readInviteMail } from '@/server/invite-mail'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['members.invite', 'members.read'],
} as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
})
const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  inviteId: z.string().trim().min(1).max(200),
})

/** The member id behind this principal, or a refusal: the invite repo takes member ids, not actors. */
function requireSeat(workspaceId: string, actorId: string): string {
  const memberId = memberIdForActor(workspaceId, actorId)
  if (!memberId) throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  return memberId
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { workspaceId } = readQuery(req, querySchema)
  const principal = requirePrincipal(req, { capability: 'members.read', workspaceId })
  requireSeat(workspaceId, principal.actorId)
  const rows = readInviteMail({ workspaceId, now: new Date().toISOString() })
  return Response.json({ rows })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  const principal = requirePrincipal(req, {
    capability: 'members.invite',
    workspaceId: body.workspaceId,
  })
  const memberId = requireSeat(body.workspaceId, principal.actorId)
  // Re-sending an invite mails new work into the workspace (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  const before = readInviteMail({
    workspaceId: body.workspaceId,
    now: new Date().toISOString(),
  }).find((r) => r.inviteId === body.inviteId)
  if (!before) throw new ApiError(404, 'No such invitation', undefined, 'unknown_invite')
  if (!before.resend.allowed)
    throw new ApiError(409, before.resend.reason, undefined, 'resend_not_allowed')
  resendInvite({
    workspaceId: body.workspaceId,
    actorId: memberId,
    inviteId: body.inviteId,
  })
  const now = new Date().toISOString()
  inviteMailRepo.appendMailEvent(body.workspaceId, {
    inviteId: body.inviteId,
    address: before.address,
    state: 'sending',
    bounceKind: null,
    actorId: memberId,
    source: 'owner',
    at: now,
  })
  const row = readInviteMail({ workspaceId: body.workspaceId, now }).find(
    (r) => r.inviteId === body.inviteId,
  )
  return Response.json({ row })
})
