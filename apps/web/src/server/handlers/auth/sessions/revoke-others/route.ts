/**
 * POST /api/auth/sessions/revoke-others — end every other session and keep the current one
 * (PRM-354 rule 2). Returns the ids that changed so the screen can say the count.
 */
import { z } from 'zod'
import { revokeOtherSessions } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  actorId: z.string().trim().min(1).max(200),
  keepSessionId: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  return Response.json(revokeOtherSessions(body))
})
