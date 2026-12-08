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
import { getDb } from '@learning-hub/db/client'
import { inviteWorkspaceIdForToken } from '@learning-hub/db/repos/invites'
import { issueMemberSession, memberSeatLapsed } from '@learning-hub/db/repos/member-sessions'
import { acceptInvite, writeAudit } from '@learning-hub/db/repos/workspace-admin'
import * as workspaceRulesRepo from '@learning-hub/db/repos/workspace-rules'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal, sessionCookie } from '@/lib/auth'
import { seatLimit } from '@/server/admin-console'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const bodySchema = z.object({
  token: z.string().trim().min(10).max(300),
  // `acceptedBy` and `signedInEmail` are no longer read: an unknown key is stripped, so older
  // clients keep working. Who accepted is the verified principal (#3934), and the invite's address
  // is not compared to the caller because a session carries no address to compare it with - the
  // acceptance is recorded as the token's, which is what it proves (#7820).
  /** TOU-001 rule 2: an explicit act on the terms shown in full; never pre-ticked, never implied. */
  acceptTerms: z.boolean().default(false),
  timezone: z.string().trim().min(1).max(60).default('UTC'),
})

export const POST = withRoute(async (req: Request) => {
  // Acceptance is made by a signed-in account, never anonymously: a route that mints a member
  // session must not be reachable without one. A member session is allowed here because a member
  // joining a second workspace is the ordinary case.
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.edit')
  const body = await readJson(req, bodySchema)
  // SUS-001 rule 2: a suspended workspace accepts no new hosted work, and acceptance is the invite
  // write that adds a person and takes a seat. The four routes that manage an invite refuse it
  // before they write; this one resolves the workspace from the token first, so the refusal comes
  // before the terms gate rather than after it (#7819).
  const inviteWorkspaceId = inviteWorkspaceIdForToken({ token: body.token })
  if (inviteWorkspaceId) assertHostedWorkAllowed(inviteWorkspaceId)
  // TOU-001: a workspace with terms gates the join on an explicit acceptance of the current text;
  // one with none has no gate and no record (rule 5). The refusal carries the text to show.
  const gate = workspaceRulesRepo.termsGateForInviteToken(body.token)
  if (gate && !body.acceptTerms) {
    throw new ApiError(
      409,
      'This workspace asks members to accept its terms before joining.',
      { terms: gate.terms },
      'terms_required',
    )
  }
  const { acceptTerms, timezone, ...accept } = body
  // The seat counts from acceptance (INV-002 rule 5), so the cap is read here, from the workspace
  // the invite belongs to, and handed to the guard that runs inside the accept transaction. Before
  // this the route passed no cap at all and the guard counted nothing (#2758).
  const joined = acceptInvite(
    { ...accept, actorId: principal.actorId },
    { seatLimitOf: (workspaceId) => seatLimit(workspaceId, new Date().toISOString()) },
  )
  if (gate) {
    workspaceRulesRepo.recordTermsAcceptance({
      workspaceId: gate.workspaceId,
      memberId: joined.memberId,
      invitationId: gate.invitationId,
      timezone,
      explicitlyAccepted: acceptTerms,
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
