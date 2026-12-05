/**
 * Webhook endpoints (WHK-001, WHK-006; spec 14.6).
 *
 * An endpoint is a URL, a secret and a list of event names. This module is pure: URL and
 * subscription checks, secret generation and the rotation overlap rule. Storage is in the
 * db repo, the network is in the server.
 */
import { toBase64Url } from '../crypto-sync'
import { CATALOG_EVENTS, isExcludedEvent } from '../automations/triggers'
import { checkHostUrl } from '../share-channels/host-policy'

export class WebhookError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'WebhookError'
  }
}

/** Both secrets stay valid this long after a rotation (WHK-001 rule 4, `proposal`). */
export const ROTATION_OVERLAP_MS = 24 * 3_600_000

export const WEBHOOK_LIMITS = { endpointsPerWorkspace: 20, urlChars: 2000 } as const

/**
 * Events about the webhook system itself. Automations may listen to them; a webhook endpoint may
 * not subscribe to them today. This is a scope decision, not a belief that they are uninteresting:
 * the better long-term shape is "subscribable, but never delivered to the endpoint they are about".
 * `webhook.disabled` sent to a different endpoint is useful; sent to itself it is a loop, and
 * `webhook.secret.rotated` is private to the owner. Until delivery can tell the two apart, they
 * stay off the webhook catalog.
 */
export const WEBHOOK_SELF_EVENTS: readonly string[] = [
  'webhook.received',
  'webhook.secret.rotated',
  'webhook.disabled',
  'webhook.enabled',
  'webhook.delivery.replayed',
]

/** Event names an endpoint may subscribe to: the catalog minus billing, identity, audit and the webhook system's own events. */
export function subscribableEvents(): readonly string[] {
  return CATALOG_EVENTS.filter((e) => !isExcludedEvent(e) && !WEBHOOK_SELF_EVENTS.includes(e))
}

/**
 * Validate a URL at save time (rules 1, 2, 9, 10). Delivery re-runs this: a hostname can
 * change its DNS answer, and the host policy documents that a string check alone cannot see
 * that. The connect-time check is not in this function and cannot be: it lives in the sender
 * each runtime delivers through, which must go through the address-pinned transport
 * (`apps/server/src/delivery-sender.ts`, `apps/web/src/server/handlers/sites/events.ts`, both
 * over `createPinnedNodePost`). A caller that sends with the global fetch gets only this
 * string check, so it is not protected against a hostname that resolves privately.
 * `ownHosts` are our public hosts, refused to avoid a loop through our own API.
 */
export function validateEndpointUrl(
  raw: string,
  opts: { allowLoopback?: boolean; ownHosts?: readonly string[] } = {},
): URL {
  if (raw.length > WEBHOOK_LIMITS.urlChars)
    throw new WebhookError('url_invalid', 'The URL is too long')
  const verdict = checkHostUrl(raw, { allowHttpLoopback: opts.allowLoopback === true })
  if (!verdict.ok) throw new WebhookError('url_invalid', `That URL is refused: ${verdict.reason}`)
  const host = verdict.url.hostname.toLowerCase()
  if ((opts.ownHosts ?? []).some((h) => h.toLowerCase() === host))
    throw new WebhookError('url_self', 'An endpoint cannot point at this workspace host')
  return verdict.url
}

/** Check a subscription list. Unknown or excluded names are refused at save time (rule 5). */
export function validateSubscription(events: readonly string[]): string[] {
  if (events.length === 0) throw new WebhookError('events_empty', 'Pick at least one event')
  const allowed = subscribableEvents()
  const out: string[] = []
  for (const e of events) {
    if (isExcludedEvent(e))
      throw new WebhookError('event_excluded', `${e} is never sent to webhooks`)
    if (!allowed.includes(e)) throw new WebhookError('event_unknown', `Unknown event: ${e}`)
    if (!out.includes(e)) out.push(e)
  }
  return out
}

/** A new secret: 32 random bytes, base64url, prefixed so a leak scanner can spot it. */
export function generateSecret(random: (n: number) => Uint8Array = defaultRandom): string {
  return `whsec_${toBase64Url(random(32))}`
}

function defaultRandom(n: number): Uint8Array {
  const out = new Uint8Array(n)
  globalThis.crypto.getRandomValues(out)
  return out
}

export interface SecretSlots {
  secret: string
  prev?: string | undefined
  prevExpiresAt?: number | undefined
}

/** Rotate: the old secret becomes the previous one for the overlap window. */
export function rotateSecret(slots: SecretSlots, now: number, next: string): SecretSlots {
  return { secret: next, prev: slots.secret, prevExpiresAt: now + ROTATION_OVERLAP_MS }
}

/** Secrets valid right now, newest first. Deliveries sign with the first one. */
export function activeSecrets(slots: SecretSlots, now: number): string[] {
  const out = [slots.secret]
  if (slots.prev !== undefined && slots.prevExpiresAt !== undefined && slots.prevExpiresAt > now)
    out.push(slots.prev)
  return out
}

/** A short public id for a secret so a receiver knows which one signed (WHK-002 rule 7). */
export function keyIdFor(secret: string, hash: (s: string) => string): string {
  return `k_${hash(`keyid\n${secret}`).slice(0, 10)}`
}
