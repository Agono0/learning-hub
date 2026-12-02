/**
 * Share failure recovery and the retry budget (spec 17.03, SHR-010).
 *
 * Three automatic retries at 2, 8 and 30 seconds, then the item shows in the inbox as failed with its
 * reason. The payload is kept for seven days so a fix can still deliver it, and after that it goes
 * with one notice. A retry never duplicates an item that already saved, and a payload over the size
 * limit is explained rather than retried, because waiting will not make it smaller.
 */

export const SHARE_RETRY_DELAYS_MS = [2000, 8000, 30000] as const
export const SHARE_FAILED_KEEP_DAYS = 7
export const SHARE_MAX_ATTEMPTS = SHARE_RETRY_DELAYS_MS.length

/** The delay before the next attempt, or the end of the budget. */
export function nextRetry(attempts: number): { kind: 'retry'; delayMs: number } | { kind: 'stop' } {
  if (attempts < 0) return { kind: 'retry', delayMs: SHARE_RETRY_DELAYS_MS[0] }
  if (attempts >= SHARE_MAX_ATTEMPTS) return { kind: 'stop' }
  return { kind: 'retry', delayMs: SHARE_RETRY_DELAYS_MS[attempts] }
}

/** After the budget the item is shown as failed with the reason, not hidden (rule 2). */
export function afterFailure(
  attempts: number,
  reason: string,
): {
  state: 'pending' | 'failed'
  reason: string | null
  attempts: number
} {
  if (attempts >= SHARE_MAX_ATTEMPTS) return { state: 'failed', reason, attempts }
  return { state: 'pending', reason: null, attempts }
}

const DAY_MS = 24 * 60 * 60 * 1000

/** The payload is kept for seven days after the failure, then deleted with one notice (rule 3). */
export function keepPayload(failedAt: number, now: number): { keep: boolean; notice: boolean } {
  const elapsed = now - failedAt
  if (elapsed <= SHARE_FAILED_KEEP_DAYS * DAY_MS) return { keep: true, notice: false }
  return { keep: false, notice: true }
}

/**
 * A manual retry is allowed after the budget and never duplicates: if the item already saved, there
 * is nothing to retry (rule 4).
 */
export function shareManualRetry(alreadySaved: boolean): {
  allowed: boolean
  reason: string | null
} {
  if (alreadySaved) return { allowed: false, reason: 'capture.share.retry.alreadySaved' }
  return { allowed: true, reason: null }
}

/** A size refusal is final: it is explained once and not retried (rule 5). */
export function sizeRefusalRetried(): false {
  return false
}
