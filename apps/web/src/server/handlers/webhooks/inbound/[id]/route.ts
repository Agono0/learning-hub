/**
 * /api/webhooks/inbound/:id : PATCH enables or disables the receiver, DELETE removes it with
 * its call ledger (spec 14.6 WHK-007). A disabled endpoint's path answers the same 404 a wrong
 * guess gets, so a sender learns nothing by probing.
 */
import { z } from 'zod'
import * as inboundWebhooksRepo from '@learning-hub/db/repos/inbound-webhooks'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { l7Guard } from '../../../l7-errors'

export const access = { public: false, scope: 'actor', capability: 'webhooks.write' } as const

const patchSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200).optional(),
  enabled: z.boolean(),
})
const deleteSchema = z.object({ workspaceId: z.string().trim().min(1).max(200).optional() })

function idParam(req: Request): string {
  const segments = new URL(req.url).pathname.split('/').filter(Boolean)
  return decodeURIComponent(segments[segments.indexOf('inbound') + 1] ?? '')
}

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'webhooks.write' })
  const body = await readJson(req, patchSchema)
  const workspace = principal.workspaceId ?? body.workspaceId
  if (!workspace) throw new ApiError(400, 'A workspace is required')
  const endpoint = l7Guard(() =>
    inboundWebhooksRepo.setInboundEnabled(idParam(req), workspace, body.enabled),
  )
  return Response.json({ endpoint })
})

export const DELETE = withRoute(async (req: Request) => {
  // Deletion also erases inbound call history, so configuration-write scope is insufficient.
  const principal = requireSessionOnly(req, {
    capability: 'webhooks.write',
    message: 'Deleting a webhook is not a key action',
  })
  const body = await readJson(req, deleteSchema)
  const workspace = principal.workspaceId ?? body.workspaceId
  if (!workspace) throw new ApiError(400, 'A workspace is required')
  l7Guard(() => inboundWebhooksRepo.deleteInboundEndpoint(idParam(req), workspace))
  return Response.json({ ok: true })
})
