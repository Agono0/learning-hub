/**
 * POST /api/auth/session-region/confirm — answer a region check (PRM-352 rule 4). Confirming keeps
 * the session and marks the region confirmed; refusing ends it and marks it suspicious.
 */
import { z } from 'zod'
import { getRegionChallenge, resolveRegionChallenge } from '@learning-hub/db/repos/session-regions'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOwner } from '@/server/session-claim'

const bodySchema = z.object({
  challengeId: z.string().trim().min(1).max(200),
  outcome: z.enum(['confirmed', 'failed']),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  // A challenge id is a claim like the `sessionId` fields `requireSessionOwner` already binds: it is
  // answered only when the row it names belongs to the verified principal (#5040). The id is a
  // UUID with 122 random bits, handed only to the session that raised the check, so possession is
  // what protects it today - and nothing enforced that if the id ever travelled. This asks the row's
  // owner instead of trusting the possession. An id that matches no row keeps the answer it had:
  // there is nothing to act on, and the refusal is about the check, not about which ids exist.
  const challenge = getRegionChallenge(body.challengeId)
  if (challenge) requireSessionOwner(principal, challenge.sessionId)
  return Response.json(resolveRegionChallenge(body))
})
