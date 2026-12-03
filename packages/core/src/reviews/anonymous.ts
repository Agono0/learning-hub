/**
 * Anonymous review (spec 09 COL-1072). The author chooses named or anonymous when asking. In
 * anonymous mode the author sees Reviewer 1, Reviewer 2 and so on, and only the system keeps the
 * mapping; a teacher can see names for moderation. The choice cannot change after the first review.
 */
export type ReviewMode = 'named' | 'anonymous'

export interface ReviewerIdentity {
  reviewerId: string
  name: string
}

/** How the author sees one reviewer. */
export function reviewerLabel(input: {
  mode: ReviewMode
  index: number
  reviewer: ReviewerIdentity
  /** A teacher moderating sees the real name whatever the mode. */
  forTeacher?: boolean
}): string {
  if (input.mode === 'named' || input.forTeacher) return input.reviewer.name
  return `Reviewer ${input.index + 1}`
}

/** The mode is fixed once the first review is submitted. */
export function modeEditable(firstSubmittedAtMs: number | null): boolean {
  return firstSubmittedAtMs === null
}

/** The author never receives the mapping in anonymous mode; moderation does. */
export function reviewerIdForAudience(input: {
  mode: ReviewMode
  reviewerId: string
  forTeacher?: boolean
}): string | null {
  if (input.mode === 'named' || input.forTeacher) return input.reviewerId
  return null
}
