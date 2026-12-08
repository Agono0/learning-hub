/**
 * POST /api/webhooks/:id/enable : reverses a disable; the failure counters clear and
 * nothing is replayed (WMG-003 rule 4, WHK-004 rule 4). Writes an audit row.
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

const schema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'webhooks.write' })
  const { id } = await ctx.params
  const { workspaceId } = await readJson(req, schema)
  requireEndpointWorkspace(principal, workspaceId)
  const out = webhooksRepo.setEndpointEnabled(id, workspaceId, true, {
    actor: principal.actorId,
  })
  if (!out) throw new ApiError(404, 'Endpoint not found')
  await emitWebhookManageEvent('webhook.enabled', workspaceId, { endpointId: id }, [
    new URL(req.url).hostname,
  ])
  return Response.json({ endpoint: out })
})
