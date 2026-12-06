/**
 * Web-push delivery rules (spec PLAT-1772, the optional push leg of the digest
 * and the reminders).
 *
 * The implementation of record is `apps/server/src/push.ts`: it configures the
 * `web-push` library from a VAPID pair and sends one payload to every stored
 * browser subscription, best-effort. What is here is what that code decides
 * before and after the send: whether push is configured at all, which subject
 * the VAPID details carry, which payload keys survive, and which failed
 * endpoints are pruned rather than retried forever.
 */

/** Subject used when `VAPID_SUBJECT` is unset. */
export const DEFAULT_VAPID_SUBJECT = 'mailto:hub@learning-hub.local'

/** How much of an endpoint a log line may show. */
export const ENDPOINT_LOG_PREFIX = 48

/** True when both halves of the VAPID pair are present. */
export function isPushConfigured(env: Record<string, string | undefined>): boolean {
  return Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY)
}

/** The VAPID subject, defaulting rather than failing. */
export function vapidSubject(env: Record<string, string | undefined>): string {
  return env.VAPID_SUBJECT?.trim() || DEFAULT_VAPID_SUBJECT
}

/**
 * Whether a failed send means the subscription is gone. 404 and 410 are the
 * push service saying the endpoint no longer exists, so the row is pruned;
 * every other failure is logged and the row is kept, because a transient 500
 * must not delete a working subscription.
 */
export function shouldPruneSubscription(statusCode: number | undefined): boolean {
  return statusCode === 404 || statusCode === 410
}

/**
 * The endpoint fragment a log line may carry. A push endpoint is a capability
 * URL: anyone holding it can send notifications to that browser, so the log
 * shows a prefix and an ellipsis and nothing more.
 */
export function endpointLogPrefix(endpoint: string): string {
  return `${endpoint.slice(0, ENDPOINT_LOG_PREFIX)}…`
}

export interface PushPayload {
  title: string
  body: string
  url?: string
  tag?: string
}

/**
 * The payload actually sent: the four known keys, with absent optional keys
 * omitted rather than sent as `undefined`, which a service worker would read as
 * a present-but-empty value.
 */
export function buildPushPayload(payload: PushPayload): Record<string, string> {
  const out: Record<string, string> = { title: payload.title, body: payload.body }
  if (payload.url !== undefined) out.url = payload.url
  if (payload.tag !== undefined) out.tag = payload.tag
  return out
}

export interface PushResult {
  sent: number
  pruned: number
}

/** What a push run reports when it never started because the VAPID pair is missing. */
export const UNCONFIGURED_RESULT: PushResult = { sent: 0, pruned: 0 }

/** The shape of a stored subscription, as both hosts hand it to the sender. */
export interface PushSubscriptionLike {
  readonly endpoint: string
  readonly keys?: unknown
}

export interface PushDeliveryDeps {
  readonly subscriptions: readonly PushSubscriptionLike[]
  readonly payload: PushPayload
  /** The library call. Each host supplies its own; the loop and the rules stay here. */
  readonly send: (subscription: PushSubscriptionLike, body: string) => Promise<unknown>
  /** Remove a subscription the push service has already forgotten. */
  readonly prune: (endpoint: string) => void
  readonly log?: (line: string) => void
}

/**
 * Send one payload to every stored subscription, and report what happened.
 *
 * This loop used to exist once per host, and two copies of it is how one host keeps the pruning rule
 * and the other keeps a stale endpoint forever. The library call, the storage read and the storage
 * write stay with the host; the order and the classification are here.
 */
export async function deliverPush(deps: PushDeliveryDeps): Promise<PushResult> {
  const body = JSON.stringify(buildPushPayload(deps.payload))
  const log = deps.log ?? ((line: string) => console.warn(line))
  const outcomes: ('sent' | 'pruned' | 'failed')[] = []
  for (const subscription of deps.subscriptions) {
    try {
      await deps.send(subscription, body)
      outcomes.push('sent')
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode
      if (shouldPruneSubscription(status)) {
        deps.prune(subscription.endpoint)
        outcomes.push('pruned')
      } else {
        outcomes.push('failed')
        log(
          `[push] delivery to ${endpointLogPrefix(subscription.endpoint)} failed: ` +
            (error instanceof Error ? error.message : String(error)),
        )
      }
    }
  }
  return summarizePush(outcomes)
}

/** Fold per-subscription outcomes into the run's report. */
export function summarizePush(outcomes: readonly ('sent' | 'pruned' | 'failed')[]): PushResult {
  return {
    sent: outcomes.filter((o) => o === 'sent').length,
    pruned: outcomes.filter((o) => o === 'pruned').length,
  }
}
