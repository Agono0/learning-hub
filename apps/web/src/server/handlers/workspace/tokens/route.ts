/**
 * Personal API tokens (spec 11.10, PRM-125 and PRM-126).
 *
 * GET /api/workspace/tokens?workspaceId=&actorId= — the tokens with the state the list shows, and
 * the capabilities this person may hand to a token (what they hold, minus the reserved ones).
 *
 * POST /api/workspace/tokens — create one. The creator's capabilities are resolved here from their
 * membership, never taken from the request, so a token cannot be wider than the person making it.
 * The reply carries the secret once and nothing stores it afterwards.
 */
import { z } from 'zod'
import { createApiToken, listApiTokens, listMembers, tokenStates } from '@learning-hub/db'
import { resolveRoleCapabilities } from '@learning-hub/core/workspace'
import { offerableCapabilities } from '@learning-hub/core/permissions/tokens'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertClaim, requirePrincipal } from '@/lib/auth'

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
})

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  creatorId: z.string().trim().min(1).max(200),
  label: z.string().trim().min(1).max(60),
  capabilities: z.array(z.string().trim().min(1).max(80)).min(1).max(80),
  expiresAt: z.string().trim().min(1).max(40),
})

/** What this member may hand to a token, resolved from their role. */
function creatorCapabilities(workspaceId: string, memberId: string): string[] {
  const member = listMembers(workspaceId).find((m) => m.id === memberId)
  if (!member) return []
  const role = {
    baseRole: member.role as Parameters<typeof resolveRoleCapabilities>[0]['baseRole'],
  }
  return [...resolveRoleCapabilities(role)]
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const { workspaceId, actorId } = readQuery(req, querySchema)
  requirePrincipal(req, { workspaceId })
  assertClaim(principal, actorId)
  const tokens = listApiTokens(workspaceId)
  return Response.json({
    tokens,
    states: tokenStates(workspaceId),
    offerable: offerableCapabilities(creatorCapabilities(workspaceId, actorId)),
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  requirePrincipal(req, { workspaceId: body.workspaceId })
  assertClaim(principal, body.creatorId)
  // Never from the request: the verified owner's membership decides what a token may carry.
  const held = creatorCapabilities(body.workspaceId, principal.actorId)
  const created = await createApiToken({
    ...body,
    creatorId: principal.actorId,
    creatorCapabilities: held,
  })
  return Response.json(created)
})
