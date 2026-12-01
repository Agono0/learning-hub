/**
 * POST /api/workspaces/domains — register a join domain (INV-004, spec
 * 15.14). A public email provider is refused with the reason (rule 3); the
 * join switch stays off until the domain verifies (rule 2).
 */
import { z } from 'zod'
import { registerDomain } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  domain: z.string().trim().min(3).max(253),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  return Response.json(registerDomain(body), { status: 201 })
})
