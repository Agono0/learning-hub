/**
 * POST /api/auth/sessions/revoke — end one session (PRM-354 rule 1). An ended session fails on its
 * next request and is never restored.
 *
 * The owner rule is checked inside `revokeSession`, against the `actorId` the client sends: with no
 * sign-in there is nothing to check it against, so the route enforces no identity and makes no
 * hosted-isolation claim. A sign-in will supply the actor instead of the body.
 */
import { z } from 'zod'
import { revokeSession } from '@learning-hub/db/repos/auth-sessions'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { assertClaim, requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  actorId: z.string().trim().min(1).max(200),
  sessionId: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  // A session is what this route acts on, and a key has none: no catalog capability stands for
  // session management, so the gate is the credential itself, the same refusal audit retention uses.
  if (principal.via === 'api_key')
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
  const body = await readJson(req, bodySchema)
  assertClaim(principal, body.actorId)
  return Response.json(revokeSession(body))
})
