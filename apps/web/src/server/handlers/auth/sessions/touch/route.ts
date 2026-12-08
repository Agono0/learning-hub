/**
 * POST /api/auth/sessions/touch — one authenticated request on a session (PRM-350 rules 2 and 3).
 * Returns whether the request may proceed, and when it may not, why and where to come back to.
 * The idle clock moves only for a session that is still active.
 */
import { z } from 'zod'
import { requestDecision } from '@learning-hub/core/auth/index'
import { touchSession } from '@learning-hub/db/repos/auth-sessions'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOwner } from '@/server/session-claim'

export const access = { public: false, scope: 'actor' } as const

const bodySchema = z.object({
  sessionId: z.string().trim().min(1).max(200),
  returnPath: z.string().trim().max(500).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  // A session is what this route acts on, and a key has none: no catalog capability stands for
  // session management, so the gate is the credential itself, the same refusal audit retention uses.
  if (principal.via === 'api_key')
    throw new ApiError(403, 'Not allowed', undefined, 'session_required')
  const body = await readJson(req, bodySchema)
  // The idle clock belongs to the session's own actor: a caller cannot keep somebody else's
  // session alive by touching its id.
  const session = requireSessionOwner(principal, body.sessionId)
  if (!session) return Response.json({ allow: false, reason: 'unknown', signIn: true })
  const decision = requestDecision(session, Date.now(), body.returnPath ?? '/')
  if (decision.allow) touchSession(session.id)
  return Response.json(decision)
})
