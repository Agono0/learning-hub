/**
 * POST /api/webhooks/:id/disable : deliveries stop at once; the endpoint and its log are
 * kept and the action writes an audit row (WMG-003 rules 4, 5 and 8).
 */
import { z } from 'zod'
import * as webhooksRepo from '@learning-hub/db/repos/webhooks'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireEndpointWorkspace } from '../../_seat'
import { emitWebhookManageEvent } from '../../manage-events'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'webhooks.write',
} as const

const schema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  reason: z.string().trim().max(200).optional(),
})

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'webhooks.write' })
  const { id } = await ctx.params
  const { workspaceId, reason } = await readJson(req, schema)
  requireEndpointWorkspace(principal, workspaceId)
  const out = webhooksRepo.setEndpointEnabled(id, workspaceId, false, {
    actor: principal.actorId,
    ...(reason ? { reason } : {}),
  })
  if (!out) throw new ApiError(404, 'Endpoint not found')
  await emitWebhookManageEvent('webhook.disabled', workspaceId, { endpointId: id }, [
    new URL(req.url).hostname,
  ])
  return Response.json({ endpoint: out })
})
