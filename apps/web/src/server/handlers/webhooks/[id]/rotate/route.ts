/**
 * POST /api/webhooks/:id/rotate : the new secret is returned once; the old one keeps
 * verifying for the 24 hour overlap so a receiver can switch without dropping deliveries
 * (WHK-001 rule 4). The rotation writes an audit row and emits webhook.secret.rotated
 * (WMG-003 rules 1, 5 and 8).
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
  capability: 'webhooks.secrets',
} as const

const schema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'webhooks.secrets' })
  const { id } = await ctx.params
  const { workspaceId } = await readJson(req, schema)
  requireEndpointWorkspace(principal, workspaceId)
  const out = webhooksRepo.rotateEndpointSecretAudited(id, workspaceId, {
    actor: principal.actorId,
  })
  if (!out) throw new ApiError(404, 'Endpoint not found')
  await emitWebhookManageEvent('webhook.secret.rotated', workspaceId, { endpointId: id }, [
    new URL(req.url).hostname,
  ])
  return Response.json(out)
})
