/**
 * POST /api/auth/session-region/confirm — answer a region check (PRM-352 rule 4). Confirming keeps
 * the session and marks the region confirmed; refusing ends it and marks it suspicious.
 */
import { z } from 'zod'
import { resolveRegionChallenge } from '@learning-hub/db/repos/session-regions'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  challengeId: z.string().trim().min(1).max(200),
  outcome: z.enum(['confirmed', 'failed']),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  return Response.json(resolveRegionChallenge(body))
})
