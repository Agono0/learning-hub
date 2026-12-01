/**
 * POST /api/workspace/tokens/revoke — end a token (PRM-125). It stays in the list with the time it
 * ended, so the person can see what they ended.
 */
import { z } from 'zod'
import { revokeApiToken } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  tokenId: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  return Response.json(revokeApiToken(body))
})
