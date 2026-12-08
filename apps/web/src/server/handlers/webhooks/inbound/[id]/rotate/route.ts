/**
 * POST /api/webhooks/inbound/:id/rotate : a new path token (and secret, under `signature`),
 * returned ONCE. The old path stops resolving at once (WHK-007 rule 10); the caller is told the
 * sender must be updated, because unlike an outgoing rotation there is no overlap to bridge.
 */
import { z } from 'zod'
import * as inboundWebhooksRepo from '@learning-hub/db/repos/inbound-webhooks'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { l7Guard } from '../../../../l7-errors'

export const access = { public: false, scope: 'actor', capability: 'webhooks.secrets' } as const

const schema = z.object({ workspaceId: z.string().trim().min(1).max(200).optional() })

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'webhooks.secrets' })
  const body = await readJson(req, schema)
  const workspace = principal.workspaceId ?? body.workspaceId
  if (!workspace) throw new ApiError(400, 'A workspace is required')
  const segments = new URL(req.url).pathname.split('/').filter(Boolean)
  const id = decodeURIComponent(segments[segments.indexOf('inbound') + 1] ?? '')
  const out = l7Guard(() => inboundWebhooksRepo.rotateInboundEndpoint(id, workspace))
  return Response.json({ ...out, senderMustUpdate: true })
})
