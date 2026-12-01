/**
 * Review safety (spec 09 COL-1075). A young member reviews only inside their class group, every
 * review passes the content safety filter before it is saved, a blocked review is refused with
 * plain words, and a teacher can remove any review, which is logged.
 */
export const REVIEW_BLOCKED_CODE = 'review_blocked'

export type ReviewSafetyProblem = 'review_blocked' | 'reviews.class-group'

export interface ReviewSafetyInput {
  /** The text a reviewer wrote, rubric comments included. */
  text: string
  /** True when the content filter refuses the text. */
  blocked: boolean
  reviewerYoung: boolean
  /** True when the reviewer and the author share a class group. */
  sameClassGroup: boolean
}

/** Why a review cannot be saved, or null when it can. */
export function reviewSafetyProblem(input: ReviewSafetyInput): ReviewSafetyProblem | null {
  if (input.reviewerYoung && !input.sameClassGroup) return 'reviews.class-group'
  if (input.blocked) return 'review_blocked'
  return null
}

/** The removal a teacher may make, kept for the log. */
export function reviewRemoval(input: {
  reviewId: string
  actorId: string
  actorIsTeacher: boolean
  nowMs: number
}): { kind: 'review.removed'; reviewId: string; actorId: string; atMs: number } | null {
  if (!input.actorIsTeacher) return null
  return {
    kind: 'review.removed',
    reviewId: input.reviewId,
    actorId: input.actorId,
    atMs: input.nowMs,
  }
}
