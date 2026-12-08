/**
 * POST /api/auth/sessions/revoke — end one session (PRM-354 rule 1). An ended session fails on its
 * next request and is never restored.
 *
 * The caller is resolved first: a key is refused because a session is what this route acts on and a
 * key has none, and the `actorId` the client sends is a claim checked against the principal rather
 * than the source of the identity. The owner rule is checked inside `revokeSession`, against that
 * same actor.
 */
import { z } from 'zod'
import { revokeSession } from '@learning-hub/db/repos/auth-sessions'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { assertClaim, requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor' } as const

const bodySchema = z.object({
  actorId: z.string().trim().min(1).max(200),
  sessionId: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  // A session is what this route acts on, and a key has none: no catalog capability stands for
  // session management, so the gate is the credential itself, the same refusal audit retention uses.
  if (principal.via === 'api_key')
    throw new ApiError(403, 'Not allowed', undefined, 'session_required')
  const body = await readJson(req, bodySchema)
  assertClaim(principal, body.actorId, { required: true })
  return Response.json(revokeSession(body))
})
