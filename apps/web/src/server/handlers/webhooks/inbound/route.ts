/**
 * /api/webhooks/inbound?workspaceId= : GET lists the workspace's inbound endpoints (never the
 * token hash or a secret), POST creates one and returns the path token (and the secret under
 * the `signature` scheme) ONCE (spec 14.6 WHK-007; the once-only rule mirrors WHK-001 rule 3).
 */
import { z } from 'zod'
import * as inboundWebhooksRepo from '@learning-hub/db/repos/inbound-webhooks'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { l7Guard } from '../../l7-errors'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['webhooks.read', 'webhooks.write'],
} as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200).optional() })
const postSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200).optional(),
  label: z.string().min(1).max(200),
  scheme: z.enum(['path', 'signature']),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'webhooks.read' })
  const { workspaceId } = readQuery(req, querySchema)
  const workspace = principal.workspaceId ?? workspaceId
  if (!workspace) throw new ApiError(400, 'A workspace is required')
  return Response.json({ endpoints: inboundWebhooksRepo.listInboundEndpoints(workspace) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'webhooks.write' })
  const body = await readJson(req, postSchema)
  const workspace = principal.workspaceId ?? body.workspaceId
  if (!workspace) throw new ApiError(400, 'A workspace is required')
  const out = l7Guard(() =>
    inboundWebhooksRepo.createInboundEndpoint({
      workspaceId: workspace,
      label: body.label,
      scheme: body.scheme,
    }),
  )
  return Response.json(out, { status: 201 })
})
