/**
 * POST /api/invites/accept — accept an invite by token (INV-002, spec
 * 15.14). The seat counts from acceptance (rule 5); the token is consumed
 * in the same transaction, so a second use grants nothing and says who
 * joined (INV-001 rule 2).
 */
import { z } from 'zod'
import { acceptInvite } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  token: z.string().trim().min(10).max(300),
  signedInEmail: z.string().trim().email().max(320).nullable().default(null),
  acceptedBy: z.string().trim().min(1).max(320),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  return Response.json(acceptInvite(body), { status: 201 })
})
