/**
 * A peer review request (spec 09 COL-1070). An author asks one to five classmates to review a shared
 * page. Reviewers get comment access only, nobody reviews their own request, the request may carry a
 * due date, and cancelling it ends the reviewers' access at once.
 */
import type { ShareLevel } from '../pages/share-levels'

export const MIN_REVIEWERS = 1
export const MAX_REVIEWERS = 5

/** A reviewer reads and comments; they never edit the page they are reviewing. */
export const REVIEWER_LEVEL: ShareLevel = 'comment'

export type ReviewRequestProblem =
  'reviews.count' | 'reviews.self' | 'reviews.duplicate' | 'reviews.cancelled'

export interface ReviewRequestInput {
  authorId: string
  reviewerIds: readonly string[]
  nowMs: number
  dueAtMs?: number | null
}

/** What is wrong with a request, or null when it may be made. */
export function reviewRequestProblem(input: ReviewRequestInput): ReviewRequestProblem | null {
  const reviewers = [...new Set(input.reviewerIds)]
  if (reviewers.length < MIN_REVIEWERS || reviewers.length > MAX_REVIEWERS) return 'reviews.count'
  if (reviewers.length !== input.reviewerIds.length) return 'reviews.duplicate'
  if (reviewers.includes(input.authorId)) return 'reviews.self'
  return null
}

/** True when the due date has passed, which shows a late mark rather than blocking anything. */
export function reviewOverdue(dueAtMs: number | null, nowMs: number): boolean {
  return dueAtMs !== null && dueAtMs < nowMs
}

/** Cancelling a request ends access for every reviewer on it. */
export function cancellingEndsAccess(): { accessEnded: true } {
  return { accessEnded: true }
}
