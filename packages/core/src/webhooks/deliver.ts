/**
 * Delivery planning (WHK-003, WHK-004; spec 14.6).
 *
 * Delivery is at least once. This module builds the envelope (ids, canonical body, size
 * trim), decides retry timing (8 attempts over about 6 hours, with jitter) and tracks the
 * consecutive-failure counter that auto-disables an endpoint. Sockets, timeouts and the
 * DNS pin belong to the server; this code never touches the network.
 */
import { canonicalJson, sha256Hex } from '../crypto-sync'
import { MAX_REDIRECT_HOPS } from '../share-channels/host-policy'

export { MAX_REDIRECT_HOPS }

/** Per attempt timeout (rule 4, `proposal`). A slow receiver is a failed receiver. */
export const DELIVERY_TIMEOUT_MS = 10_000

/** Body cap in bytes (rule 8). Larger payloads are trimmed with a marker. */
export const MAX_BODY_BYTES = 256 * 1024

/** Delay before each retry in seconds; 7 retries after the first try, 8 attempts total. */
export const WEBHOOK_RETRY_S = [30, 120, 600, 1800, 3600, 7200, 10800] as const
export const WEBHOOK_MAX_ATTEMPTS = WEBHOOK_RETRY_S.length + 1

export interface HubEnvelope {
  id: string
  type: string
  workspaceId: string
  createdAt: number
  data: unknown
}

export interface BuiltBody {
  body: string
  trimmed: boolean
}

/**
 * Canonical JSON body for an event. When it is over the cap, `data` is dropped and replaced
 * with a marker and the path to fetch the full object through the API (rule 8).
 */
export function buildBody(env: HubEnvelope, fetchPath: string, cap = MAX_BODY_BYTES): BuiltBody {
  const full = canonicalJson(env)
  if (new TextEncoder().encode(full).length <= cap) return { body: full, trimmed: false }
  const slim = { ...env, data: { trimmed: true, fetch: fetchPath } }
  return { body: canonicalJson(slim), trimmed: true }
}

/** Stable key for one delivery of one event to one endpoint: the receiver's dedupe id. */
export function deliveryKey(endpointId: string, eventId: string): string {
  return `d_${sha256Hex(`${endpointId}\n${eventId}`).slice(0, 24)}`
}

/** Success is a 2xx. Everything else, and a timeout (no status), is a failure (rule 3). */
export function isDeliverySuccess(status: number | undefined): boolean {
  return status !== undefined && status >= 200 && status < 300
}

/** Delay in ms before attempt `n` (2-based), or null when attempts are exhausted. */
export function nextAttemptDelayMs(
  attempt: number,
  random: () => number = Math.random,
): number | null {
  const base = WEBHOOK_RETRY_S[attempt - 2]
  if (attempt <= 1) return 0
  if (base === undefined) return null
  return Math.round(base * 1000 * (0.85 + random() * 0.3))
}

/** Follow a redirect only to the same origin and within the hop cap (rule 9). */
export function redirectAllowed(from: URL, to: URL, hops: number): boolean {
  return hops < MAX_REDIRECT_HOPS && from.origin === to.origin
}

// ─── Lifecycle (WHK-004) ─────────────────────────────────────────────────────

export const AUTO_DISABLE = { consecutiveFailures: 20, windowMs: 24 * 3_600_000 } as const

export interface HealthState {
  failureCount: number
  /** When the current unbroken run of failures began. */
  failingSince?: number | undefined
  disabledAt?: number | undefined
  disabledReason?: string | undefined
  /** Owner threshold, lower than the default only (rule 8). */
  threshold?: number | undefined
}

export interface HealthUpdate {
  state: HealthState
  /** True exactly once, when this delivery tipped the endpoint into disabled (rule 9). */
  justDisabled: boolean
}

/** Fold one delivery outcome into the endpoint health. Test deliveries never count (rule 6). */
export function recordDelivery(
  state: HealthState,
  outcome: { ok: boolean; test?: boolean; now: number; reason?: string },
): HealthUpdate {
  if (outcome.test === true || state.disabledAt !== undefined) return { state, justDisabled: false }
  if (outcome.ok)
    return { state: { ...state, failureCount: 0, failingSince: undefined }, justDisabled: false }
  const failureCount = state.failureCount + 1
  const failingSince = state.failingSince ?? outcome.now
  const limit = Math.min(
    state.threshold ?? AUTO_DISABLE.consecutiveFailures,
    AUTO_DISABLE.consecutiveFailures,
  )
  const tooMany = failureCount >= limit
  const tooLong = outcome.now - failingSince >= AUTO_DISABLE.windowMs
  if (tooMany || tooLong)
    return {
      state: {
        ...state,
        failureCount,
        failingSince,
        disabledAt: outcome.now,
        disabledReason: outcome.reason ?? 'failures',
      },
      justDisabled: true,
    }
  return { state: { ...state, failureCount, failingSince }, justDisabled: false }
}

/** Re-enable: clear the counter, keep the secret, replay nothing (rule 4, 7). */
export function reenable(state: HealthState): HealthState {
  return { threshold: state.threshold, failureCount: 0 }
}

/** Preview of a backlog replay: the count and range, before anything is sent (rule 5). */
export function replayPreview(
  eventTimes: readonly number[],
  since: number,
): { count: number; from: number | null; to: number | null } {
  const inRange = eventTimes.filter((t) => t >= since).sort((a, b) => a - b)
  return {
    count: inRange.length,
    from: inRange[0] ?? null,
    to: inRange[inRange.length - 1] ?? null,
  }
}

/** True when a disabled endpoint is old enough to flag for cleanup, never to delete (rule 10). */
export function flagForCleanup(state: HealthState, now: number): boolean {
  return state.disabledAt !== undefined && now - state.disabledAt >= 30 * 24 * 3_600_000
}
