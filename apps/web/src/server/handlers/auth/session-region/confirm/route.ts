/**
 * POST /api/auth/session-region/confirm — answer a region check (PRM-352 rule 4). Confirming keeps
 * the session and marks the region confirmed; refusing ends it and marks it suspicious.
 */
import { z } from 'zod'
import { getRegionChallenge, resolveRegionChallenge } from '@learning-hub/db/repos/session-regions'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOwner } from '@/server/session-claim'

const bodySchema = z.object({
  challengeId: z.string().trim().min(1).max(200),
  outcome: z.enum(['confirmed', 'failed']),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  // A session is what this route acts on, and a key has none: no catalog capability stands for
  // session management, so the gate is the credential itself, the same refusal audit retention uses.
  if (principal.via === 'api_key')
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
  const body = await readJson(req, bodySchema)
  // The challenge id is a claim, like the session ids the report route takes: the answer is written
  // only when the session the check belongs to is the caller's own. The sibling route checks the
  // session it is handed; this one is handed a challenge, so the session comes from the row. A
  // challenge whose session row is gone has nothing to act on, and an unknown id keeps
  // `resolveRegionChallenge`'s own answer so the route is not a probe for which ids exist.
  const challenge = getRegionChallenge(body.challengeId)
  if (challenge && requireSessionOwner(principal, challenge.sessionId) === null) {
    throw new ApiError(403, 'Not allowed', undefined, 'actor_mismatch')
  }
  return Response.json(resolveRegionChallenge(body))
})
