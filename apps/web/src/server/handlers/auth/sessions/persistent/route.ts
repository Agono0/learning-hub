/**
 * POST /api/auth/sessions/persistent — the "stay signed in" choice on one session (PRM-356 rule 2).
 * Stored on the row, so it can be undone from another device, and it never touches the absolute
 * expiry.
 */
import { z } from 'zod'
import { setSessionPersistent } from '@learning-hub/db/repos/auth-sessions'
import { readJson, withRoute } from '@/lib/api'
import { assertClaim } from '@/lib/auth'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'

const bodySchema = z.object({
  actorId: z.string().trim().min(1).max(200),
  sessionId: z.string().trim().min(1).max(200),
  persistent: z.boolean(),
})

export const POST = withRoute(async (req: Request) => {
  // A session is what this route acts on, and a key has none: no catalog capability stands for
  // session management, so the gate is the credential itself, the same refusal audit retention uses.
  const principal = requireSessionOnly(req)
  const body = await readJson(req, bodySchema)
  assertClaim(principal, body.actorId)
  return Response.json(setSessionPersistent(body))
})
