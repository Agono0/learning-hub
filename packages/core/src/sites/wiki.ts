/**
 * A wiki is a site with review markers (spec 14.4 SIT-008). Each page says whether somebody
 * checked it and when, and a page nobody checked reads as unverified, never as verified.
 *
 * Staleness is computed from the verification date and the page's interval, so it never needs a
 * background job to flip a row, and it never blocks reading or editing: it only informs.
 */
import { SiteError } from './errors'

export type StoredReviewState = 'unverified' | 'verified' | 'needs_review'
/** What a reader sees, which adds the computed `stale`. */
export type ReviewState = StoredReviewState | 'stale'

export const DEFAULT_REVIEW_INTERVAL_DAYS = 180
const DAY_MS = 86_400_000

export interface ReviewMark {
  state: StoredReviewState
  verifiedAt: number | null
  verifiedBy: string | null
  intervalDays: number
}

export const emptyMark: ReviewMark = {
  state: 'unverified',
  verifiedAt: null,
  verifiedBy: null,
  intervalDays: DEFAULT_REVIEW_INTERVAL_DAYS,
}

/**
 * The marker a reader sees. A verified page past its interval is stale; a page that was never
 * verified stays unverified even when its interval has passed, because there is no date to age.
 */
export function reviewStateOf(mark: ReviewMark, now: number): ReviewState {
  if (mark.state !== 'verified' || mark.verifiedAt === null) return mark.state
  const interval = Math.max(1, mark.intervalDays) * DAY_MS
  return now - mark.verifiedAt >= interval ? 'stale' : 'verified'
}

/** Days since the last verification, or null when the page was never verified. */
export function ageDays(mark: ReviewMark, now: number): number | null {
  if (mark.verifiedAt === null) return null
  return Math.max(0, Math.floor((now - mark.verifiedAt) / DAY_MS))
}

/**
 * Verify a page. Only an editor can, and the caller has already resolved that; this refuses the
 * empty actor so a verification always names a person (rule 9).
 */
export function verify(mark: ReviewMark, actorId: string, now: number): ReviewMark {
  if (actorId.trim().length === 0)
    throw new SiteError('not_editor', 'A verification needs the editor who made it')
  return {
    state: 'verified',
    verifiedAt: now,
    verifiedBy: actorId,
    intervalDays: Math.max(1, mark.intervalDays),
  }
}

/** Editing a verified page resets the marker: the check applied to the text that was there. */
export function resetOnEdit(mark: ReviewMark): ReviewMark {
  if (mark.state === 'verified') return { ...mark, state: 'needs_review' }
  return mark
}

/** Set a page's own review interval. One day is the floor; there is no "never review". */
export function setReviewInterval(mark: ReviewMark, days: number): ReviewMark {
  if (!Number.isFinite(days) || days < 1 || days > 3650)
    throw new SiteError('invalid', 'A review interval is between 1 and 3650 days')
  return { ...mark, intervalDays: Math.floor(days) }
}

/** The owner dashboard: pages that are stale or waiting for review, oldest first. */
export function pagesNeedingReview(
  marks: readonly { pageId: string; mark: ReviewMark }[],
  now: number,
): { pageId: string; state: ReviewState; ageDays: number | null }[] {
  return marks
    .map((m) => ({
      pageId: m.pageId,
      state: reviewStateOf(m.mark, now),
      ageDays: ageDays(m.mark, now),
    }))
    .filter((m) => m.state === 'stale' || m.state === 'needs_review' || m.state === 'unverified')
    .sort((a, b) => (b.ageDays ?? 0) - (a.ageDays ?? 0))
}
