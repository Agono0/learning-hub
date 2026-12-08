/** GET /api/webhooks/:id/deliveries?workspaceId=&limit= : attempts, newest first (WHK-003). */
import { z } from 'zod'
import * as webhooksRepo from '@learning-hub/db/repos/webhooks'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireEndpointWorkspace } from '../../_seat'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'webhooks.read',
} as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  limit: z.coerce.number().int().min(1).max(200).default(50),
})

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'webhooks.read' })
  const { id } = await ctx.params
  const { workspaceId, limit } = readQuery(req, querySchema)
  requireEndpointWorkspace(principal, workspaceId)
  if (!webhooksRepo.getEndpoint(id, workspaceId)) throw new ApiError(404, 'Endpoint not found')
  return Response.json({ deliveries: webhooksRepo.listDeliveries(id, limit) })
})
