/**
 * POST /api/webhooks/:id/rotate : new secret returned once; the old one stays valid for the
 * 24 hour overlap so a receiver can switch without dropping deliveries (WHK-001 rule 4).
 */
import { z } from 'zod'
import { webhooksRepo } from '@learning-hub/db'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const schema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const { workspaceId } = await readJson(req, schema)
  const out = webhooksRepo.rotateEndpointSecret(id, workspaceId)
  if (!out) throw new ApiError(404, 'Endpoint not found')
  return Response.json(out)
})
