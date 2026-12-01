/**
 * POST /api/workspaces/invites — create an invite (INV-001, spec 15.14).
 *
 * The five facts (workspace, address, role, inviter, expiry) are decided by
 * core; the token is returned ONCE for the email link and only its hash
 * persists (rule 8). The seat counts from acceptance, not from here
 * (ENT-004 rule 4).
 */
import { z } from 'zod'
import { createInvite } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'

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
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  return Response.json(createInvite(body), { status: 201 })
})
