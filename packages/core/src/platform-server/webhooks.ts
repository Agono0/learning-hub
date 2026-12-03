/**
 * `LEARNING_HUB_WEBHOOKS` parsing, as a rule rather than as a side effect.
 *
 * The implementation of record is `apps/server/src/webhooks.ts` (spec
 * PLAT-1774). It warns to the console and validates event names against the
 * `HubEventMap` catalog; here the catalog is an argument and the skips are
 * returned, so the parsing rules can be tested directly.
 *
 * Rules, from the spec:
 * - comma-separated `eventName=url` pairs;
 * - a malformed entry (no `=`, empty name, empty url) is skipped, not fatal;
 * - an event name outside the catalog is skipped, not subscribed;
 * - delivery is best-effort: 3 s timeout, failures logged and never fatal.
 */

/** Delivery timeout the implementation uses for every webhook POST. */
export const WEBHOOK_TIMEOUT_MS = 3000

export interface WebhookTarget {
  event: string
  url: string
}

export type WebhookSkipReason = 'malformed' | 'unknown-event'

export interface WebhookSkip {
  reason: WebhookSkipReason
  /** The rejected event name, only when it is safe to echo (no `=` seen). */
  event?: string
}

export interface ParsedWebhookSpec {
  targets: WebhookTarget[]
  skipped: WebhookSkip[]
}

/**
 * Parse the spec into subscriptions.
 *
 * `knownEvents` is the catalog the implementation validates against; an event
 * outside it is skipped rather than subscribed to nothing.
 */
export function parseWebhookSpec(
  spec: string | undefined,
  knownEvents: readonly string[],
): ParsedWebhookSpec {
  const targets: WebhookTarget[] = []
  const skipped: WebhookSkip[] = []
  if (!spec || !spec.trim()) return { targets, skipped }

  const known = new Set(knownEvents)
  for (const part of spec.split(',')) {
    const entry = part.trim()
    if (!entry) continue
    const eq = entry.indexOf('=')
    if (eq <= 0 || eq === entry.length - 1) {
      skipped.push({ reason: 'malformed' })
      continue
    }
    const event = entry.slice(0, eq).trim()
    const url = entry.slice(eq + 1).trim()
    // The implementation checks only that `=` is present and not last, then
    // trims; `event= ` therefore yields an empty url rather than a skip. That
    // asymmetry is copied rather than fixed here, because this module's job is
    // to state the shipped rule, not to change it.
    if (!known.has(event)) {
      skipped.push({ reason: 'unknown-event', event })
      continue
    }
    targets.push({ event, url })
  }
  return { targets, skipped }
}
