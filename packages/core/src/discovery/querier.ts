/**
 * Scan and query rate limiting (spec 26-local-sync DISC-062 rules 1 to 4).
 *
 * The device bounds its own querying and nobody else's: a misbehaving peer cannot make this
 * device query faster (rule 4), because the limiter only ever sees local intents. Manual
 * refreshes are capped per burst (rule 1), known-service queries back off exponentially per RFC
 * 6762 (rule 2), and a pull-to-refresh during an active scan restarts the window instead of
 * stacking a second query (rule 3).
 */

/** Manual refreshes are limited to one per burst window (rule 1, proposal). */
export const MANUAL_REFRESH_INTERVAL_MS = 5_000

/** First backoff step for a known-service query (rule 2). */
export const BACKOFF_BASE_MS = 1_000

/** Backoff cap, so a long-running scan still re-queries eventually (rule 2). */
export const BACKOFF_CAP_MS = 60_000

/** Exponential backoff for the nth retry, capped (rule 2). */
export function backoffFor(attempt: number): number {
  if (!Number.isFinite(attempt) || attempt <= 0) return BACKOFF_BASE_MS
  const step = BACKOFF_BASE_MS * 2 ** Math.min(attempt - 1, 16)
  return Math.min(step, BACKOFF_CAP_MS)
}

export type QueryIntent = 'manual_refresh' | 'pull_to_refresh' | 'scheduled_scan' | 'peer_request'

export interface QueryDecision {
  allowed: boolean
  /** What the caller should do instead of querying. */
  action: 'query' | 'restart_window' | 'wait'
  /** How long to wait when the answer is `wait`. */
  retryAfterMs: number
  /** True when the intent came from a peer and was ignored for rate purposes (rule 4). */
  ignoredPeerIntent: boolean
}

/** The self-side query limiter for one device. */
export class QueryLimiter {
  private lastManualRefreshAt: number | null = null
  private scanWindowStartedAt: number | null = null

  /** A scan is running; pull-to-refresh restarts it rather than stacking (rule 3). */
  noteScanStarted(now: number): void {
    this.scanWindowStartedAt = now
  }

  noteScanEnded(): void {
    this.scanWindowStartedAt = null
  }

  get scanning(): boolean {
    return this.scanWindowStartedAt !== null
  }

  /** Decides one local intent (rules 1 to 4). */
  decide(intent: QueryIntent, now: number): QueryDecision {
    if (intent === 'peer_request') {
      // Rule 4: another device asking for results never raises this device's rate.
      return { allowed: false, action: 'wait', retryAfterMs: 0, ignoredPeerIntent: true }
    }
    if (intent === 'pull_to_refresh') {
      if (this.scanWindowStartedAt !== null) {
        this.scanWindowStartedAt = now
        return {
          allowed: true,
          action: 'restart_window',
          retryAfterMs: 0,
          ignoredPeerIntent: false,
        }
      }
      // With no scan running a pull-to-refresh is an ordinary manual refresh.
      return this.decide('manual_refresh', now)
    }
    if (intent === 'scheduled_scan') {
      return { allowed: true, action: 'query', retryAfterMs: 0, ignoredPeerIntent: false }
    }
    const last = this.lastManualRefreshAt
    const elapsed = last === null ? Infinity : now - last
    if (elapsed >= MANUAL_REFRESH_INTERVAL_MS) {
      this.lastManualRefreshAt = now
      return { allowed: true, action: 'query', retryAfterMs: 0, ignoredPeerIntent: false }
    }
    return {
      allowed: false,
      action: 'wait',
      retryAfterMs: MANUAL_REFRESH_INTERVAL_MS - elapsed,
      ignoredPeerIntent: false,
    }
  }
}
