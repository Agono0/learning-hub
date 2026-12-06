/**
 * Webhook delivery worker (lane L7, spec 14.6 WHK-003/004): turns one event into signed
 * deliveries and retries the ones that failed.
 *
 * The network is injected as `send`, so this file never opens a socket itself. The server
 * supplies a sender built on its pinned fetch (which refuses a destination that resolves to
 * a private address at connect time, the part the string-level host policy cannot see) and
 * honours the 10 second timeout and the same-origin redirect rule from core. The host
 * policy is re-run here at delivery time, because DNS can change between save and send.
 *
 * Delivery is at least once: a crash between `send` and `recordAttempt` can repeat a
 * delivery, which is why every one carries a delivery id the receiver dedupes on.
 */
import { createHash } from 'node:crypto'
import {
  DELIVERY_TIMEOUT_MS,
  WEBHOOK_MAX_ATTEMPTS,
  buildBody,
  deliveryHeaders,
  isDeliverySuccess,
  keyIdFor,
  nextAttemptDelayMs,
  validateEndpointUrl,
  deliveryKey,
  type HubEnvelope,
} from '@learning-hub/core/webhooks'
import { getDb, type LearningHubDB } from './client'
import * as hooks from './repos/webhooks'

export interface SendResult {
  /** HTTP status, absent on a timeout or network failure. */
  status?: number
  error?: string
  durationMs?: number
}
export type Sender = (req: {
  url: string
  headers: Record<string, string>
  body: string
  timeoutMs: number
}) => Promise<SendResult>

const sha = (s: string) => createHash('sha256').update(s).digest('hex')

/** One attempt: sign with the newest secret, send, record. Returns what was recorded. */
async function attempt(
  ep: { id: string; url: string; allowLoopback: boolean },
  eventId: string,
  body: string,
  n: number,
  o: { send: Sender; now: number; random?: () => number; test?: boolean; ownHosts?: string[] },
  db: LearningHubDB,
): Promise<{ ok: boolean; justDisabled: boolean }> {
  let url: URL
  try {
    // Re-check at delivery time: the host policy again, then the sender pins the address.
    url = validateEndpointUrl(ep.url, {
      allowLoopback: ep.allowLoopback && process.env['NODE_ENV'] !== 'production',
      ...(o.ownHosts ? { ownHosts: o.ownHosts } : {}),
    })
  } catch (e) {
    const r = hooks.recordAttempt(
      {
        endpointId: ep.id,
        eventId,
        attempt: n,
        ok: false,
        reason: e instanceof Error ? e.message : 'url refused',
        now: o.now,
        ...(o.test ? { test: true } : {}),
      },
      db,
    )
    return { ok: false, justDisabled: r.justDisabled }
  }
  const secrets = hooks.secretsForDelivery(ep.id, db, o.now)
  const secret = secrets[0]!
  const headers = deliveryHeaders(
    {
      secret,
      keyId: keyIdFor(secret, sha),
      body,
      host: url.host,
      pathAndQuery: `${url.pathname}${url.search}`,
      timestamp: o.now,
    },
    { deliveryId: deliveryKey(ep.id, eventId), eventId },
  )
  const res = await o.send({ url: url.href, headers, body, timeoutMs: DELIVERY_TIMEOUT_MS })
  const ok = isDeliverySuccess(res.status)
  const delay = ok ? null : nextAttemptDelayMs(n + 1, o.random)
  const rec = hooks.recordAttempt(
    {
      endpointId: ep.id,
      eventId,
      attempt: n,
      ok,
      ...(res.status !== undefined ? { responseStatus: res.status } : {}),
      ...(res.durationMs !== undefined ? { durationMs: res.durationMs } : {}),
      ...(ok ? {} : { reason: res.error ?? `status ${res.status ?? 'none'}` }),
      // A test delivery is never retried and never counts toward the failure threshold.
      nextAttemptAt:
        !ok && !o.test && delay !== null && n < WEBHOOK_MAX_ATTEMPTS ? o.now + delay : null,
      body,
      now: o.now,
      ...(o.test ? { test: true } : {}),
    },
    db,
  )
  return { ok, justDisabled: rec.justDisabled }
}

/**
 * Publish an event: append it to the pull stream, then deliver to every enabled endpoint of
 * the workspace subscribed to it. Returns the event id and the endpoints that auto-disabled
 * on this event, so the caller can send the owner one notice each (WHK-004 rule 9).
 */
export async function publishEvent(
  event: { workspaceId: string; type: string; data: unknown; id?: string },
  o: { send: Sender; now?: number; random?: () => number; ownHosts?: string[] },
  db: LearningHubDB = getDb(),
): Promise<{ eventId: string; delivered: number; failed: number; disabled: string[] }> {
  const now = o.now ?? Date.now()
  const row = hooks.appendEvent({ ...event, now }, db)
  const env: HubEnvelope = {
    id: row.id,
    type: row.type,
    workspaceId: row.workspaceId,
    createdAt: now,
    data: row.data,
  }
  const { body } = buildBody(
    env,
    `/api/webhooks/events?workspaceId=${encodeURIComponent(row.workspaceId)}`,
  )
  let delivered = 0
  let failed = 0
  const disabled: string[] = []
  for (const ep of hooks.endpointsForEvent(event.workspaceId, event.type, db)) {
    const r = await attempt(
      ep,
      row.id,
      body,
      1,
      {
        send: o.send,
        now,
        ...(o.random ? { random: o.random } : {}),
        ...(o.ownHosts ? { ownHosts: o.ownHosts } : {}),
      },
      db,
    )
    if (r.ok) delivered += 1
    else failed += 1
    if (r.justDisabled) disabled.push(ep.id)
  }
  return { eventId: row.id, delivered, failed, disabled }
}

/** Retry deliveries whose time has come. A disabled endpoint's retries are dropped. */
export async function retryDeliveries(
  o: { send: Sender; now?: number; random?: () => number; ownHosts?: string[] },
  db: LearningHubDB = getDb(),
): Promise<{ attempted: number; dropped: number }> {
  const now = o.now ?? Date.now()
  let attempted = 0
  let dropped = 0
  for (const d of hooks.dueDeliveries(now, db)) {
    // Claim the marker before doing anything with it. Closing it first is what keeps one sweep
    // from sending the same attempt twice; doing that close conditionally is what keeps two
    // workers from sending it at all.
    if (!hooks.claimDueDelivery(d.id, now, db)) continue
    const ep = hooks.endpointRow(d.endpointId, db)
    if (!ep || !ep.enabled || d.body === null) {
      dropped += 1
      continue
    }
    await attempt(
      ep,
      d.eventId,
      d.body,
      d.attempt + 1,
      {
        send: o.send,
        now,
        ...(o.random ? { random: o.random } : {}),
        ...(o.ownHosts ? { ownHosts: o.ownHosts } : {}),
      },
      db,
    )
    attempted += 1
  }
  return { attempted, dropped }
}

/** Test delivery from the settings screen: signed like a real one, never counted (rule 6). */
export async function sendTest(
  endpointId: string,
  workspaceId: string,
  o: { send: Sender; now?: number; ownHosts?: string[] },
  db: LearningHubDB = getDb(),
): Promise<{ ok: boolean } | null> {
  if (!hooks.getEndpoint(endpointId, workspaceId, db)) return null
  const now = o.now ?? Date.now()
  const env: HubEnvelope = {
    id: `test_${now}`,
    type: 'webhook.test',
    workspaceId,
    createdAt: now,
    data: { sample: true },
  }
  const { body } = buildBody(env, '/api/webhooks/events')
  const ep = hooks.endpointRow(endpointId, db)!
  const r = await attempt(
    ep,
    env.id,
    body,
    1,
    { send: o.send, now, test: true, ...(o.ownHosts ? { ownHosts: o.ownHosts } : {}) },
    db,
  )
  return { ok: r.ok }
}
