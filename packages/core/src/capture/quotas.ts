/**
 * Capture quotas and fairness (spec 17.25 RLS-005).
 *
 * Per-user capture limits are stated, and hitting one explains what to do. Limits: items per day
 * and total size. The VALUES ARE OPEN in the spec (unverified), so they are product decisions made
 * here and documented in the PR: 200 items a day and 100 MiB of capture text and attachments in
 * all. A warning shows at 80 percent. At the limit new captures wait locally (they are queued,
 * never dropped, rule 4). The usage page shows the numbers. Every user has the same limits
 * unless a plan changes them (no paid tiers are assumed, rule 6).
 *
 * Pure. The caller counts today's captures and the total bytes and passes them in.
 */

export interface CaptureLimits {
  itemsPerDay: number
  /** Total stored capture size in bytes. */
  totalBytes: number
}

/** The same for every user (rule 6). Decision: open values in the spec, chosen generously. */
export const DEFAULT_CAPTURE_LIMITS: CaptureLimits = {
  itemsPerDay: 200,
  totalBytes: 100 * 1024 * 1024,
}

/** The warning starts at 80 percent (rule 2). */
export const WARN_FRACTION = 0.8

export interface CaptureUsage {
  itemsToday: number
  totalBytes: number
}

export type CaptureQuotaLevel = 'ok' | 'warning' | 'limit'

export interface QuotaMeter {
  used: number
  limit: number
  /** 0 to 1, capped at 1. */
  fraction: number
  level: CaptureQuotaLevel
}

export interface QuotaStatus {
  items: QuotaMeter
  bytes: QuotaMeter
  /** The worse of the two meters. */
  level: CaptureQuotaLevel
  /** Which meter caused the level, so the banner can say what to do. Null when ok. */
  limitedBy: 'items' | 'bytes' | null
}

const RANK: Record<CaptureQuotaLevel, number> = { ok: 0, warning: 1, limit: 2 }

function meter(used: number, limit: number): QuotaMeter {
  const safeLimit = Math.max(1, limit)
  const fraction = Math.min(1, Math.max(0, used) / safeLimit)
  const level: CaptureQuotaLevel =
    used >= safeLimit ? 'limit' : fraction >= WARN_FRACTION ? 'warning' : 'ok'
  return { used: Math.max(0, used), limit: safeLimit, fraction, level }
}

/** Where usage stands against the limits. */
export function quotaStatus(
  usage: CaptureUsage,
  limits: CaptureLimits = DEFAULT_CAPTURE_LIMITS,
): QuotaStatus {
  const items = meter(usage.itemsToday, limits.itemsPerDay)
  const bytes = meter(usage.totalBytes, limits.totalBytes)
  const level = RANK[items.level] >= RANK[bytes.level] ? items.level : bytes.level
  const limitedBy =
    level === 'ok' ? null : RANK[items.level] >= RANK[bytes.level] ? 'items' : 'bytes'
  return { items, bytes, level, limitedBy }
}

export type AdmitDecision =
  | { admit: true; warn: boolean }
  | { admit: false; wait: true; reason: 'items' | 'bytes'; retryAfter: 'tomorrow' | 'free-space' }

/**
 * May a new capture of `incomingBytes` be stored now? At the limit the answer is "wait": the
 * capture is kept in the local outbox and retried (rule 3), never dropped (rule 4). An item limit
 * clears tomorrow; a size limit clears when the person frees space.
 */
export function admitCapture(
  usage: CaptureUsage,
  incomingBytes: number,
  limits: CaptureLimits = DEFAULT_CAPTURE_LIMITS,
): AdmitDecision {
  if (usage.itemsToday + 1 > limits.itemsPerDay) {
    return { admit: false, wait: true, reason: 'items', retryAfter: 'tomorrow' }
  }
  if (usage.totalBytes + Math.max(0, incomingBytes) > limits.totalBytes) {
    return { admit: false, wait: true, reason: 'bytes', retryAfter: 'free-space' }
  }
  const after = quotaStatus(
    { itemsToday: usage.itemsToday + 1, totalBytes: usage.totalBytes + Math.max(0, incomingBytes) },
    limits,
  )
  return { admit: true, warn: after.level !== 'ok' }
}

/** Plan-adjusted limits: a plan may only raise a limit, never lower it below the default (rule 6). */
export function limitsForPlan(extra: Partial<CaptureLimits> = {}): CaptureLimits {
  return {
    itemsPerDay: Math.max(DEFAULT_CAPTURE_LIMITS.itemsPerDay, extra.itemsPerDay ?? 0),
    totalBytes: Math.max(DEFAULT_CAPTURE_LIMITS.totalBytes, extra.totalBytes ?? 0),
  }
}
