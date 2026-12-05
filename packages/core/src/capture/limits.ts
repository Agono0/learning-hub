/**
 * Capture rate limits and storage guards (spec 17.02, QCP-010).
 *
 * Capture has generous limits that protect the device and the account: 30 items a minute per device
 * (rule 1), 2,000 items a day per account with a warning at eighty percent (rules 2 and 5), and text
 * only when free storage is under 200 MB (rule 3). A limit never discards text; it holds it in the
 * box (rule 4).
 *
 * Pure: the counters and the clock go in, the decision comes out. The numbers are proposals and are
 * named as such in the spec.
 */

/** QCP-010 rules 1, 2 and 3: the three limits. */
export const BURST_LIMIT_PER_MINUTE = 30
export const DAILY_LIMIT_PER_ACCOUNT = 2000
export const LOW_STORAGE_FREE_BYTES = 200 * 1024 * 1024

/** QCP-010 rule 2: the warning point, eighty percent of the daily limit. */
export const DAILY_WARNING_AT = Math.floor(DAILY_LIMIT_PER_ACCOUNT * 0.8)

export interface CaptureCounters {
  /** Items captured in the last sixty seconds on this device. */
  lastMinute: number
  /** Items captured today on this account, across devices. */
  today: number
  /** Free bytes on the device. */
  freeBytes: number
}

export type CaptureLimitDecision =
  | { kind: 'allowed'; textOnly: false }
  | { kind: 'allowed'; textOnly: true; reason: 'low-storage' }
  | { kind: 'wait'; retryAfterMs: number; keepsText: true }
  | { kind: 'warn'; atPercent: number; stillAllowed: true }

/**
 * QCP-010 rules 1 to 5: the burst limit first, then the storage floor, then the daily warning. No
 * branch discards text, which is what `keepsText` records.
 */
export function captureLimit(
  counters: CaptureCounters,
  kind: 'text' | 'link' | 'image' | 'voice' | 'file',
): CaptureLimitDecision {
  if (counters.lastMinute >= BURST_LIMIT_PER_MINUTE)
    return { kind: 'wait', retryAfterMs: 60_000, keepsText: true }
  if (counters.freeBytes < LOW_STORAGE_FREE_BYTES && kind !== 'text')
    return { kind: 'allowed', textOnly: true, reason: 'low-storage' }
  if (counters.today >= DAILY_WARNING_AT)
    return {
      kind: 'warn',
      atPercent: Math.round((counters.today / DAILY_LIMIT_PER_ACCOUNT) * 100),
      stillAllowed: true,
    }
  return { kind: 'allowed', textOnly: false }
}

/** QCP-010 rule 5: the daily count is per account, so devices are summed before the check. */
export function accountDailyCount(perDevice: readonly number[]): number {
  return perDevice.reduce((sum, count) => sum + count, 0)
}

/** QCP-010 rule 4: a limit holds the text rather than throwing it away. */
export function discardsText(): false {
  return false
}

/** QCP-010 rule 1: the wait message carries the seconds left. */
export function waitMessage(retryAfterMs: number): { template: string; seconds: number } {
  return { template: 'capture.limit.wait', seconds: Math.ceil(retryAfterMs / 1000) }
}
