/**
 * POST /api/webhooks/inbound/:id/test : the owner's "does my rule hear it" button (WHK-007 UI).
 * Emits one `webhook.received` event with a marked synthetic payload, so a test never looks like
 * a sender's call: it writes no row in the idempotency ledger and does not touch last-call.
 */
import { z } from 'zod'
import { dispatchEvent } from '@learning-hub/db/automation-engine'
import { createStoredExecutor } from '@learning-hub/db/automation-executors'
import { workspaceRunQuota } from '@learning-hub/db/repos/automation-quota'
import { publishEvent, type Sender } from '@learning-hub/db/webhook-delivery'
import * as inboundWebhooksRepo from '@learning-hub/db/repos/inbound-webhooks'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { getPinnedSender } from '@/server/pinned-sender'

const schema = z.object({ workspaceId: z.string().trim().min(1).max(200).optional() })

const send: Sender = async (req) => {
  const started = Date.now()
  // A stored destination is only delivered through the address-pinned transport: with none
  // registered the send is refused, never sent with the global fetch (#2752).
  const pinned = getPinnedSender()
  if (!pinned) return { error: 'blocked', durationMs: Date.now() - started }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), req.timeoutMs)
  try {
    const res = await pinned(req.url, {
      method: 'POST',
      headers: req.headers,
      body: req.body,
      redirect: 'manual',
      signal: controller.signal,
    })
    return { status: res.status, durationMs: Date.now() - started }
  } catch (error) {
    const name = error instanceof Error ? error.name : 'network'
    return {
      error: name === 'AddressRefusedError' ? 'blocked' : name,
      durationMs: Date.now() - started,
    }
  } finally {
    clearTimeout(timer)
  }
}

/** Exported so tests can drive the sender directly, as the site-event sender is. */
export const inboundTestSender = send

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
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
  const { eventId } = await publishEvent(
    { workspaceId: workspace, type: 'webhook.received', data },
    { send, ownHosts: [new URL(req.url).hostname] },
  )
  try {
    await dispatchEvent(
      { type: 'webhook.received', workspaceId: workspace, sourceId: eventId, payload: data },
      { executor: createStoredExecutor(), runQuota: workspaceRunQuota },
    )
  } catch {
    // A rule's failure lives in its own run record, never in the test's answer.
  }
  return Response.json({ ok: true, eventId }, { status: 200 })
})
