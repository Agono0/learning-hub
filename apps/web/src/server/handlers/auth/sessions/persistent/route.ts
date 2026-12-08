/**
 * POST /api/auth/sessions/persistent — the "stay signed in" choice on one session (PRM-356 rule 2).
 * Stored on the row, so it can be undone from another device, and it never touches the absolute
 * expiry.
 */
import { z } from 'zod'
import { setSessionPersistent } from '@learning-hub/db/repos/auth-sessions'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { assertClaim, requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor' } as const

const bodySchema = z.object({
  actorId: z.string().trim().min(1).max(200),
  sessionId: z.string().trim().min(1).max(200),
  persistent: z.boolean(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  // A session is what this route acts on, and a key has none: no catalog capability stands for
  // session management, so the gate is the credential itself, the same refusal audit retention uses.
  if (principal.via === 'api_key')
    throw new ApiError(403, 'Not allowed', undefined, 'session_required')
  const body = await readJson(req, bodySchema)
  assertClaim(principal, body.actorId, { required: true })
  return Response.json(setSessionPersistent(body))
})
