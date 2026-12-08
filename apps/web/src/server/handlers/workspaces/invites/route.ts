/**
 * /api/workspaces/invites — create and list invites (INV-001, spec 15.14;
 * PRM-012, 022, 025, 029).
 *
 * POST creates: the five facts (workspace, address, role, inviter, expiry)
 * are decided by core; the token is returned ONCE for the email link and
 * only its hash persists (rule 8). Every attempt counts against the rate
 * counters (PRM-025 rule 2) and live pending invites hold seats (PRM-029
 * rule 1).
 *
 * GET lists: live rows soonest-expiry first, expired rows apart (PRM-022
 * rule 1), never the token (rule 4).
 */
import { z } from 'zod'
import { createInvite, listWorkspaceInvites } from '@learning-hub/db/repos/workspace-admin'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertMemberClaim, requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'
import { seatLimit } from '@/server/admin-console'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['members.invite', 'members.read'],
} as const

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(320),
  role: z.string().trim().min(1).max(50),
  expiryDays: z.number().int().min(1).max(30).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  // main's claim check first: the caller must be the member they say they are in
  // that workspace, which is what makes the actorId in the body trustworthy.
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  requireKeyHolds(principal, 'members.invite')
  // A suspended workspace accepts no new hosted work (SUS-001 rule 2); the invite is new work.
  assertHostedWorkAllowed(body.workspaceId)
  // The cap is the workspace's plan, read here: a seat limit in the request body was a number the
  // caller chose, so an invite could carry 999 past a five-seat plan (PRM-029).
  return Response.json(
    createInvite(body, { seatLimit: seatLimit(body.workspaceId, new Date().toISOString()) }),
    { status: 201 },
  )
})

const listSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  viewerId: z.string().trim().min(1).max(200),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  // readQuery, not a hand-built parse: it is where a key is held to its pin (see lib/api).
  const q = readQuery(req, listSchema)
  // viewerId is a claim, not an identity: the caller must be that member (same check as POST).
  assertMemberClaim(principal, q.workspaceId, q.viewerId)
  requireKeyHolds(principal, 'members.read')
  return Response.json(listWorkspaceInvites(q))
})
