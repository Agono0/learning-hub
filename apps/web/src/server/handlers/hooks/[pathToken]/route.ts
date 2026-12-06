/**
 * POST /api/hooks/:pathToken — accept a call from another service (spec 14.6 WHK-007).
 *
 * The address is the capability, so this route is public: no principal, the path token and (for
 * the `signature` scheme) the HMAC are the whole check. Order of checks: the token resolves to a
 * live endpoint, the body is read bounded and parsed, the scheme verifies, the idempotency key
 * claims once. Only then does the one `webhook.received` event land on the workspace stream and
 * run the workspace's rules (rule 4). The answer is a short acknowledgement with the event id —
 * never the rules' result, so a slow rule cannot time out the sender (rule 9), and a duplicate
 * key returns the first call's answer with nothing re-emitted (rule 6).
 *
 * Refusals carry a machine `code` and never a stack trace (rule 5, API-005); an unknown,
 * rotated-away or disabled path is the same plain 404 a wrong guess gets.
 */
import { dispatchEvent } from '@learning-hub/db/automation-engine'
import { createStoredExecutor } from '@learning-hub/db/automation-executors'
import { workspaceRunQuota } from '@learning-hub/db/repos/automation-quota'
import { publishEvent, type Sender } from '@learning-hub/db/webhook-delivery'
import * as inboundWebhooksRepo from '@learning-hub/db/repos/inbound-webhooks'
import {
  IDEMPOTENCY_HEADER,
  INBOUND_MAX_BODY_BYTES,
  INBOUND_SIGNATURE_HEADERS,
  InboundWebhookError,
  createInboundRateTracker,
  hashCallerAddress,
  hashPathToken,
  parseInboundBody,
  verifyInboundCall,
} from '@learning-hub/core/webhooks/inbound'
import { ApiError, readBoundedBodyText, withRoute } from '@/lib/api'
import { clientAddress } from '@/server/public-limits'
import { getPinnedSender } from '@/server/pinned-sender'

/** The pinned sender, same contract as the site events: the runtime's fetch, own hosts refused. */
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

function pathTokenParam(req: Request): string {
  const segments = new URL(req.url).pathname.split('/').filter(Boolean)
  return decodeURIComponent(segments[segments.indexOf('hooks') + 1] ?? '')
}

function refuse(status: number, code: string, text: string): never {
  throw new ApiError(status, text, { code }, code)
}

/** One tracker per process, shared by every call this worker answers. */
const inboundRate = createInboundRateTracker()

/** Exported so tests can drive the sender directly, as the site-event sender is. */
export const hookSender = send

export const POST = withRoute(async (req: Request) => {
  const pathToken = pathTokenParam(req)

  // Rule 7: the address is public, so the flood control comes before any lookup. The refusal is
  // the same plain 429 whether or not the token exists, so it is not an oracle for guessing.
  //
  // The window is counted per caller where the install can tell callers apart: `clientAddress` reads
  // the rightmost hop no trusted proxy appended, and returns null unless `LH_TRUSTED_PROXIES` names
  // the proxy in front, so a direct install keeps the path token as the key exactly as before. The
  // address is hashed, so the tracker holds no address; `createInboundRateTracker` says what each
  // window is worth and which one is the real budget.
  const caller = clientAddress(req)
  const limitKey = caller ? hashCallerAddress(caller) : hashPathToken(pathToken)
  if (inboundRate.check(limitKey, Date.now()) === 'refuse')
    return Response.json({ error: 'Too many requests' }, { status: 429 })

  const endpoint = inboundWebhooksRepo.endpointByPathToken(pathToken)
  if (!endpoint) return Response.json({ error: 'Not found' }, { status: 404 })

  // Rule 3: the body is read through the bounded request reader; over the cap is a 413 before
  // any parsing happens. Rule 5: a bad body is a machine code, never a stack trace.
  let bodyText: string
  try {
    bodyText = await readBoundedBodyText(req, INBOUND_MAX_BODY_BYTES)
  } catch (err) {
    if (err instanceof ApiError && err.status === 413)
      refuse(413, 'too_large', 'That body is too large')
    throw err
  }
  let payload: unknown
  try {
    payload = parseInboundBody(bodyText)
  } catch (err) {
    if (err instanceof InboundWebhookError) refuse(400, err.code, err.message)
    throw err
  }

  // Rule 2: the `signature` scheme checks the HMAC over the exact bytes sent, with the shared
  // window, so a replay is refused.
  const url = new URL(req.url)
  const verdict = verifyInboundCall({
    scheme: endpoint.scheme as 'path' | 'signature',
    secrets: inboundWebhooksRepo.secretsForInbound(endpoint),
    body: bodyText,
    host: url.host,
    pathAndQuery: url.pathname + url.search,
    timestampHeader: req.headers.get(INBOUND_SIGNATURE_HEADERS.timestamp),
    signatureHeader: req.headers.get(INBOUND_SIGNATURE_HEADERS.signature),
    now: Date.now(),
  })
  if (!verdict.ok) {
    inboundWebhooksRepo.recordCallStatus(endpoint.id, 'rejected')
    refuse(401, verdict.code, 'The signature could not be verified')
  }

  // Rule 6: the idempotency key claims once; the winner's event id is what every retry reads.
  const idemKey = req.headers.get(IDEMPOTENCY_HEADER) ?? globalThis.crypto.randomUUID()
  const receivedAt = Date.now()
  const eventId = `evt_${globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`
  const claim = inboundWebhooksRepo.claimCall({
    endpointId: endpoint.id,
    idemKey,
    eventId,
    status: 'accepted',
    now: receivedAt,
  })
  if (claim.kind === 'duplicate') {
    return Response.json({ ok: true, duplicate: true, eventId: claim.eventId }, { status: 200 })
  }

  const data = { endpointId: endpoint.id, receivedAt, payload }
  try {
    await publishEvent(
      { workspaceId: endpoint.workspaceId, type: 'webhook.received', data, id: eventId },
      { send, ownHosts: [url.hostname] },
    )
  } catch {
    // The event stream is best effort for the sender; the claim already made the call durable.
  }
  try {
    await dispatchEvent(
      {
        type: 'webhook.received',
        workspaceId: endpoint.workspaceId,
        sourceId: eventId,
        payload: data,
      },
      { executor: createStoredExecutor(), runQuota: workspaceRunQuota },
    )
  } catch {
    // A rule's failure lives in its own run record, never in the sender's acknowledgement.
  }
  inboundWebhooksRepo.recordCallStatus(endpoint.id, 'ok', receivedAt)
  return Response.json({ ok: true, duplicate: false, eventId }, { status: 200 })
})
