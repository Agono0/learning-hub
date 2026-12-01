/**
 * POST /api/workspaces/domains/verify — record a domain verification result
 * (INV-004 rule 2, spec 15.14). The DNS or well-known-file proof itself is
 * hosted work; this stores the outcome with its date and method.
 */
import { z } from 'zod'
import { markDomainVerified } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  domainId: z.string().trim().min(1).max(200),
  method: z.enum(['dns-txt', 'well-known-file']),
  ok: z.boolean(),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  return Response.json(markDomainVerified(body))
})
