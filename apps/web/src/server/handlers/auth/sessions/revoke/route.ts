/**
 * POST /api/auth/sessions/revoke — end one session (PRM-354 rule 1). Only the account owner may end
 * it; an ended session fails on its next request and is never restored.
 */
import { z } from 'zod'
import { revokeSession } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'

const bodySchema = z.object({
  actorId: z.string().trim().min(1).max(200),
  sessionId: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(req, bodySchema)
  return Response.json(revokeSession(body))
})
