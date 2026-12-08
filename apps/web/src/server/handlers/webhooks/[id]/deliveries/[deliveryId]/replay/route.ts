/**
 * POST /api/webhooks/:id/deliveries/:deliveryId/replay : queues the delivery again with a
 * derived key so receivers can tell it apart; refused once the stored body was trimmed per
 * the retention rule (WMG-002 rules 4 and 5).
 */
import { z } from 'zod'
import * as webhooksRepo from '@learning-hub/db/repos/webhooks'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireEndpointWorkspace } from '../../../../_seat'
import { l7Guard } from '../../../../../l7-errors'
import { emitWebhookManageEvent } from '../../../../manage-events'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'webhooks.deliver',
} as const

const schema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

export const POST = withRoute(
  async (req: Request, ctx: { params: Promise<{ id: string; deliveryId: string }> }) => {
    const principal = requirePrincipal(req, { capability: 'webhooks.deliver' })
    const { id, deliveryId } = await ctx.params
    const { workspaceId } = await readJson(req, schema)
    requireEndpointWorkspace(principal, workspaceId)
    if (!webhooksRepo.getEndpoint(id, workspaceId)) throw new ApiError(404, 'Endpoint not found')
    const replay = l7Guard(() => webhooksRepo.replayDelivery(id, deliveryId))
    await emitWebhookManageEvent(
      'webhook.delivery.replayed',
      workspaceId,
      { endpointId: id, deliveryId, replayDeliveryId: replay.id },
      [new URL(req.url).hostname],
    )
    return Response.json({ delivery: replay }, { status: 201 })
  },
)
