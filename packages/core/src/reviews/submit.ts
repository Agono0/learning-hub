/**
 * Submitting and editing a review (spec 09 COL-1073). A review is a draft until it is submitted. A
 * submitted review stays editable for fifteen minutes and is locked after that. The author sees
 * submitted reviews only, and a reviewer can withdraw before the author has opened it.
 */
export const EDIT_WINDOW_MS = 15 * 60 * 1000

export type ReviewStatus = 'draft' | 'submitted' | 'withdrawn'

export interface ReviewTiming {
  status: ReviewStatus
  submittedAtMs: number | null
  openedAtMs: number | null
}

/** What a review is right now: still editable, locked, or a draft. */
export function reviewPhase(
  review: ReviewTiming,
  nowMs: number,
): 'draft' | 'editable' | 'locked' | 'withdrawn' {
  if (review.status === 'draft') return 'draft'
  if (review.status === 'withdrawn') return 'withdrawn'
  if (review.submittedAtMs === null) return 'locked'
  return nowMs - review.submittedAtMs <= EDIT_WINDOW_MS ? 'editable' : 'locked'
}

export function canEditReview(review: ReviewTiming, nowMs: number): boolean {
  return reviewPhase(review, nowMs) === 'editable'
}

/** The author sees submitted reviews only; a draft is the reviewer's own business. */
export function visibleToAuthor(review: ReviewTiming): boolean {
  return review.status === 'submitted'
}

/** A reviewer withdraws only before the author opened the review. */
export function canWithdraw(review: ReviewTiming): boolean {
  return review.status === 'submitted' && review.openedAtMs === null
}
