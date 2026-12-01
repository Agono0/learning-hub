/**
 * POST /api/workspace/tokens/rotate — rotate a token (PRM-126). The new secret comes back once, the
 * old token keeps working for the 24 hour overlap, and a second rotation inside an overlap is
 * refused with `rotation_in_progress`.
 */
import { z } from 'zod'
import { rotateApiToken } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  tokenId: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  return Response.json(await rotateApiToken(body))
})
