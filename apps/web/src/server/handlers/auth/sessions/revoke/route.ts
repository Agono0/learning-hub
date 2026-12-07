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
import { readJson, withRoute } from '@/lib/api'
import { assertClaim } from '@/lib/auth'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'

const bodySchema = z.object({
  actorId: z.string().trim().min(1).max(200),
  sessionId: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  // A session is what this route acts on, and a key has none: no catalog capability stands for
  // session management, so the gate is the credential itself, the same refusal audit retention uses.
  const principal = requireSessionOnly(req)
  const body = await readJson(req, bodySchema)
  assertClaim(principal, body.actorId)
  return Response.json(revokeSession(body))
})
