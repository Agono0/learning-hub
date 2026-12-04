/**
 * POST /api/invites/accept — accept an invite by token (INV-002, spec
 * 15.14). The seat counts from acceptance (rule 5); the token is consumed
 * in the same transaction, so a second use grants nothing and says who
 * joined (INV-001 rule 2).
 *
 * This is one of the two places a member session is issued (spec 11 PRM-002 rule 5). The invite is
 * accepted by a signed-in account, so the seat is bound to that account's actor, and a member who is
 * not the install owner leaves with a session for the workspace they just joined - otherwise the seat is a
 * row nobody can act through. An owner keeps the session they came with: their session already
 * reaches every workspace, and replacing it with a workspace-bound one would narrow it.
 */
import { z } from 'zod'
import {
  acceptInvite,
  getDb,
  issueMemberSession,
  memberSeatLapsed,
  workspaceRulesRepo,
  writeAudit,
} from '@learning-hub/db'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal, sessionCookie } from '@/lib/auth'

const bodySchema = z.object({
  token: z.string().trim().min(10).max(300),
  signedInEmail: z.string().trim().email().max(320).nullable().default(null),
  acceptedBy: z.string().trim().min(1).max(320),
  /** The person ticked the workspace terms; required while the workspace has terms. */
  acceptTerms: z.boolean().optional(),
  timezone: z.string().trim().min(1).max(100).default('UTC'),
})

export const POST = withRoute(async (req: Request) => {
  // Acceptance is made by a signed-in account, never anonymously: a route that mints a member
  // session must not be reachable without one. A member session is allowed here because a member
  // joining a second workspace is the ordinary case.
  const principal = requirePrincipal(req, { allowMember: true })
  const body = await readJson(req, bodySchema)
  // The workspace's terms gate joining (WS-1): no acceptance, no seat.
  const gate = workspaceRulesRepo.termsGateForInviteToken(body.token)
  if (gate && body.acceptTerms !== true) {
    throw new ApiError(
      409,
      'This workspace has terms. Accept them to join.',
      undefined,
      'terms_required',
    )
  }
  const { acceptTerms, timezone, ...acceptInput } = body
  const joined = acceptInvite({ ...acceptInput, actorId: principal.actorId })
  if (gate) {
    workspaceRulesRepo.recordTermsAcceptance({
      workspaceId: joined.workspaceId,
      memberId: joined.memberId,
      invitationId: gate.invitationId,
      timezone,
      explicitlyAccepted: acceptTerms === true,
    })
  }
  if (principal.isOwner) {
    return Response.json(joined, { status: 201 })
  }
  // MXP-001 rule 4: a seat whose end date has arrived is a removed seat. The answer is the
  // invite's own refusal for a link that cannot be used - never a word about the seat, the person
  // or the date, because whoever holds this link has not been proven to be that person. The real
  // reason goes in the audit row, where the link holder cannot read it.
  if (memberSeatLapsed({ workspaceId: joined.workspaceId, memberId: joined.memberId })) {
    writeAudit(getDb(), {
      workspaceId: joined.workspaceId,
      actor: 'system',
      action: 'denied',
      target: joined.memberId,
      newValue: { reason: 'end-date', at: 'invite.accept' },
    })
    throw new ApiError(403, 'this invite link is not valid')
  }
  const issued = issueMemberSession({
    workspaceId: joined.workspaceId,
    memberId: joined.memberId,
    deviceLabel: 'invite',
  })
  const response = Response.json(
    { ...joined, session: { expiresAt: issued.expiresAt, workspaceId: issued.workspaceId } },
    { status: 201 },
  )
  response.headers.append('set-cookie', sessionCookie(req, issued.token, issued.expiresAt))
  return response
})
