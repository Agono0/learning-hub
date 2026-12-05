/**
 * The version a review saw (spec 09 COL-1074). A review records the page version it read, so the
 * author sees a changed-since-review mark once the page moves on. A reviewer can ask to review
 * again, and that starts a new draft rather than reopening the old one.
 */
export interface ReviewVersion {
  versionId: string
  pageId: string
  reviewedAtMs: number
}

/** The version is taken when the review is submitted, not when the draft is opened. */
export function versionForReview(input: {
  pageVersionId: string
  pageId: string
  submittedAtMs: number
}): ReviewVersion {
  return { versionId: input.pageVersionId, pageId: input.pageId, reviewedAtMs: input.submittedAtMs }
}

/** True when the page has moved past the version this review read. */
export function changedSinceReview(
  review: { versionId: string | null },
  currentVersionId: string,
): boolean {
  if (review.versionId === null) return false
  return review.versionId !== currentVersionId
}

/** A re-review opens a fresh draft; the earlier review stays as it was. */
export function rereviewStartsDraft(): { status: 'draft'; replacesEarlier: false } {
  return { status: 'draft', replacesEarlier: false }
}
