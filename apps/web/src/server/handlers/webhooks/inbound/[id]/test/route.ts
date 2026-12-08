/**
 * POST /api/webhooks/inbound/:id/test : the owner's "does my rule hear it" button (WHK-007 UI).
 * Emits one `webhook.received` event with a marked synthetic payload, so a test never looks like
 * a sender's call: it writes no row in the idempotency ledger and does not touch last-call.
 *
 * The send goes through the registered address-pinned transport and is refused when none is
 * registered, the same contract as the inbound delivery route: a stored destination is checked at
 * connect time, not only by the host string.
 */
import { z } from 'zod'
import { dispatchEvent } from '@learning-hub/db/automation-engine'
import { createStoredExecutor } from '@learning-hub/db/automation-executors'
import { workspaceRunQuota } from '@learning-hub/db/repos/automation-quota'
import { publishEvent, type Sender } from '@learning-hub/db/webhook-delivery'
import * as inboundWebhooksRepo from '@learning-hub/db/repos/inbound-webhooks'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pinnedWebhookSender } from '@/server/pinned-sender'

export const access = { public: false, scope: 'actor', capability: 'webhooks.deliver' } as const

const schema = z.object({ workspaceId: z.string().trim().min(1).max(200).optional() })

/** The sender the test delivery goes through. Exported so tests can drive it directly. */
export const inboundTestEventSender: Sender = pinnedWebhookSender

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'webhooks.deliver' })
  const body = await readJson(req, schema)
  const workspace = principal.workspaceId ?? body.workspaceId
  if (!workspace) throw new ApiError(400, 'A workspace is required')
  const segments = new URL(req.url).pathname.split('/').filter(Boolean)
  const id = decodeURIComponent(segments[segments.indexOf('inbound') + 1] ?? '')
  // The workspace check is the same one the mutation routes make: another workspace's id is a
  // plain not-found (WHK-007 rule 8).
  const endpoints = inboundWebhooksRepo.listInboundEndpoints(workspace)
  if (!endpoints.some((e) => e.id === id)) throw new ApiError(404, 'Endpoint not found')
  const receivedAt = Date.now()
  const data = { endpointId: id, receivedAt, payload: { test: true } }
  const { eventId, delivered, failed, disabled } = await publishEvent(
    { workspaceId: workspace, type: 'webhook.received', data },
    { send: inboundTestEventSender, ownHosts: [new URL(req.url).hostname] },
  )
  try {
    await dispatchEvent(
      { type: 'webhook.received', workspaceId: workspace, sourceId: eventId, payload: data },
      { executor: createStoredExecutor(), runQuota: workspaceRunQuota },
    )
  } catch {
    // A rule's failure lives in its own run record, never in the test's answer.
  }
  // The delivery counts belong in the answer: a test whose delivery failed and a test that
  // reached the endpoint used to return the same body, from a button whose whole job is to say
  // which one happened (#5049).
  return Response.json({ ok: true, eventId, delivered, failed, disabled }, { status: 200 })
})
