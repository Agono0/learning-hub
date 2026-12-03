/**
 * Freshness and verified pages (spec 04.35 PGS-463, PGS-464). Pure. A page can ask to be reviewed
 * again after 30, 90, 180 or 365 days; only the renew action resets the clock, an edit never does.
 * A verified page records who verified it and until when, and loses the state when someone other
 * than the verifier edits it.
 */

export const REVIEW_INTERVAL_DAYS = [30, 90, 180, 365] as const
export type ReviewIntervalDays = (typeof REVIEW_INTERVAL_DAYS)[number]
/** The verification lengths are the same four periods (PGS-464 rule 1). */
export const VERIFY_DAYS = REVIEW_INTERVAL_DAYS
/** Search score boost for a verified page: 5 percent of the score (PGS-464 rule 6). */
export const VERIFIED_SCORE_BOOST = 0.05

const DAY = 86_400_000

export function isReviewInterval(value: number): value is ReviewIntervalDays {
  return (REVIEW_INTERVAL_DAYS as readonly number[]).includes(value)
}

export interface FreshnessInput {
  intervalDays: number | null
  lastReviewedAt: number | null
  /** The page's creation time, the clock's start when it was never reviewed. */
  createdAt: number
  now: number
}

export interface FreshnessView {
  /** Whole days past the end of the interval, zero when not past it. */
  overdueDays: number
  outdated: boolean
  /** When the interval ends, or null with no interval. */
  dueAt: number | null
}

/** PGS-463 rules 2, 5 and 6: outdated once the interval ends; no interval, never outdated. */
export function freshnessView(input: FreshnessInput): FreshnessView {
  if (input.intervalDays === null || !isReviewInterval(input.intervalDays)) {
    return { overdueDays: 0, outdated: false, dueAt: null }
  }
  const start = input.lastReviewedAt ?? input.createdAt
  const dueAt = start + input.intervalDays * DAY
  const outdated = input.now >= dueAt
  return {
    overdueDays: outdated ? Math.floor((input.now - dueAt) / DAY) : 0,
    outdated,
    dueAt,
  }
}

export type VerifiedState = 'none' | 'verified' | 'expired' | 'invalidated'

export interface VerifiedInput {
  verifiedBy: string | null
  verifiedAt: number | null
  verifiedUntil: number | null
  /** Edits made after the verification, by the actor that made them (from the page audit). */
  editsSince: readonly { actorId: string; at: number }[]
  now: number
}

/**
 * PGS-464 rules 3 and 4. An edit by anyone other than the verifier removes the state (`invalidated`,
 * and the activity feed says so); a page past its expiry reads as `expired`. The verifier's own
 * edits keep it.
 */
export function verifiedState(input: VerifiedInput): VerifiedState {
  if (input.verifiedBy === null || input.verifiedAt === null || input.verifiedUntil === null) {
    return 'none'
  }
  const foreign = input.editsSince.some(
    (e) => e.at > (input.verifiedAt ?? 0) && e.actorId !== input.verifiedBy,
  )
  if (foreign) return 'invalidated'
  return input.now >= input.verifiedUntil ? 'expired' : 'verified'
}

export function verifiedUntilFrom(now: number, days: number): number | null {
  return (VERIFY_DAYS as readonly number[]).includes(days) ? now + days * DAY : null
}

/** A search score with the fixed verified boost applied; other pages keep their score. */
export function boostedScore(score: number, state: VerifiedState): number {
  return state === 'verified' ? score * (1 + VERIFIED_SCORE_BOOST) : score
}
