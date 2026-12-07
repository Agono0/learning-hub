/**
 * Bulk re-certification (spec LMS-137). Pure helpers for the counts of a run. A run goes through
 * certificates in bounded batches. One that cannot be re-issued does not stop the rest, and it is
 * counted under the reason the single re-issue would have given.
 */

/**
 * The reasons a failed re-issue is counted under, one per `l9.recert.why.*` sentence. A named set,
 * so the preview's catalog keys can be compared to it and a new reason cannot ship without its
 * sentence in both locales (#6386).
 */
export const RECERT_FAILURE_CODES = [
  'audit_incomplete',
  'audit_missing',
  'audit_stale',
  'error',
  'no_certificate',
  'revoked',
  'unknown_course',
] as const

export type RecertFailureCode = (typeof RECERT_FAILURE_CODES)[number]

/** The most certificates handled in one call. */
export const RECERT_BATCH = 500

export interface RecertCounts {
  /** Certificates this run will look at, fixed when it starts. */
  total: number
  /** Looked at so far. */
  processed: number
  reissued: number
  /** Already on the current rule and content, so nothing to do. */
  current: number
  /** Revoked or expired: a re-issue does not apply. Expired ones need a re-certification. */
  skipped: number
  failed: number
  /** Failures by reason code, one per `RECERT_FAILURE_CODES` member. */
  failures: Partial<Record<RecertFailureCode, number>>
}

export type RecertOutcome =
  | { kind: 'reissued' }
  | { kind: 'current' }
  | { kind: 'skipped' }
  | { kind: 'failed'; code: RecertFailureCode }

export const emptyCounts = (total: number): RecertCounts => ({
  total,
  processed: 0,
  reissued: 0,
  current: 0,
  skipped: 0,
  failed: 0,
  failures: {},
})

export function addOutcome(c: RecertCounts, o: RecertOutcome): RecertCounts {
  const next: RecertCounts = { ...c, processed: c.processed + 1, failures: { ...c.failures } }
  if (o.kind === 'failed') {
    next.failed += 1
    next.failures[o.code] = (next.failures[o.code] ?? 0) + 1
  } else {
    next[o.kind] += 1
  }
  return next
}

/** What a preview reports before anything is changed. */
export interface RecertPreview {
  wouldReissue: number
  wouldFail: number
  alreadyCurrent: number
  skipped: number
  total: number
  /** Failures the run would count, by reason code, one per `RECERT_FAILURE_CODES` member. */
  failures: Partial<Record<RecertFailureCode, number>>
  /** How many calls the run will take at the batch size. */
  batches: number
}

export const batchesFor = (total: number): number => Math.ceil(total / RECERT_BATCH)

/** Whole percent done, never above 100 and never moving backwards when the total is zero. */
export function percentDone(c: RecertCounts): number {
  if (c.total <= 0) return 100
  return Math.min(100, Math.floor((c.processed / c.total) * 100))
}
