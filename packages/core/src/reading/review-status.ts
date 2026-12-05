/**
 * A comment's review status (spec 18/36 CMT-004).
 *
 * Four statuses, and every change is a line in the comment's own log with who changed it and when,
 * because a review whose history is not kept cannot be argued with later. Reopening is allowed from
 * any settled status; a change to the status a comment already has is not a change and writes no
 * line, so a double click does not fill the log with noise.
 */

export const REVIEW_STATUSES = ['open', 'accepted', 'rejected', 'done'] as const

export type ReviewStatus = (typeof REVIEW_STATUSES)[number]

export interface StatusChange {
  from: ReviewStatus
  to: ReviewStatus
  /** The reviewer's display name at the time of the change. */
  by: string
  at: string
}

export interface ReviewMark {
  id: string
  page: number
  number: number
  quote: string
  status: ReviewStatus
  log: StatusChange[]
}

export type TransitionResult =
  | { ok: true; mark: ReviewMark; changed: boolean }
  | { ok: false; reason: 'unknown-status' | 'missing-actor' }

export function isReviewStatus(value: string): value is ReviewStatus {
  return (REVIEW_STATUSES as readonly string[]).includes(value)
}

export function statusLabelKey(status: ReviewStatus): string {
  return `review.status.${status}`
}

export function transition(
  mark: ReviewMark,
  next: ReviewStatus,
  by: string,
  at: string,
): TransitionResult {
  if (!isReviewStatus(next)) return { ok: false, reason: 'unknown-status' }
  if (!by.trim()) return { ok: false, reason: 'missing-actor' }
  if (mark.status === next) return { ok: true, mark, changed: false }
  const line: StatusChange = { from: mark.status, to: next, by: by.trim(), at }
  return { ok: true, mark: { ...mark, status: next, log: [...mark.log, line] }, changed: true }
}

export function counts(marks: readonly ReviewMark[]): Record<ReviewStatus, number> {
  const tally: Record<ReviewStatus, number> = { open: 0, accepted: 0, rejected: 0, done: 0 }
  for (const mark of marks) tally[mark.status] += 1
  return tally
}

export function byStatus(marks: readonly ReviewMark[], status: ReviewStatus): ReviewMark[] {
  return marks.filter((mark) => mark.status === status)
}

/** Open and reopened comments: what a reviewer still has to answer. */
export function outstanding(marks: readonly ReviewMark[]): ReviewMark[] {
  return byStatus(marks, 'open')
}

export function settled(marks: readonly ReviewMark[]): boolean {
  return marks.every((mark) => mark.status !== 'open')
}
