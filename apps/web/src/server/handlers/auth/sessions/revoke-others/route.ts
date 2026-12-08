/**
 * POST /api/auth/sessions/revoke-others — end every other session and keep the current one
 * (PRM-354 rule 2). Returns the ids that changed so the screen can say the count.
 */
import { z } from 'zod'
import { revokeOtherSessions } from '@learning-hub/db/repos/auth-sessions'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { assertClaim, requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'session.manage' } as const

const bodySchema = z.object({
  actorId: z.string().trim().min(1).max(200),
  keepSessionId: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'session.manage' })
  // A session is what this route acts on, and a key has none: no catalog capability stands for
  // session management, so the gate is the credential itself, the same refusal audit retention uses.
  if (principal.via === 'api_key')
    throw new ApiError(403, 'Not allowed', undefined, 'session_required')
  const body = await readJson(req, bodySchema)
  assertClaim(principal, body.actorId, { required: true })
  return Response.json(revokeOtherSessions(body))
})
