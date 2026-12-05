/**
 * Page review requests (spec 04.35 PGS-461, PGS-462). Pure. An author names 1 to 10 reviewers and an
 * optional due date and note. Each reviewer approves or asks for changes. All approvals approve the
 * review, one request for changes changes it, and an edit after the request flags the earlier
 * approvals instead of dropping them (rule 6).
 */

export const MIN_REVIEWERS = 1
export const MAX_REVIEWERS = 10
export const MAX_REVIEW_NOTE = 300
export const MAX_REVIEW_COMMENT = 1000
/** A review overdue this long tells the author once (PGS-462 rule 6). */
export const OVERDUE_NOTICE_DAYS = 14

export type PageReviewVote = 'pending' | 'approve' | 'changes'
export type PageReviewState = 'open' | 'approved' | 'changes' | 'canceled'

export interface PageReviewVoteRow {
  userId: string
  vote: PageReviewVote
  comment: string | null
  votedAt: number | null
}

export type ReviewRequestProblem =
  | 'no-reviewers'
  | 'too-many-reviewers'
  | 'duplicate-reviewer'
  | 'bad-reviewer'
  | 'note-too-long'
  | 'bad-due-date'

/** A due date is a calendar day with no time (PGS-462 rule 1). */
export function isDueDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const d = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}

export function validateReviewRequest(input: {
  reviewers: readonly string[]
  dueDate?: string | null
  note?: string | null
}): ReviewRequestProblem | null {
  if (input.reviewers.length < MIN_REVIEWERS) return 'no-reviewers'
  if (input.reviewers.length > MAX_REVIEWERS) return 'too-many-reviewers'
  const seen = new Set<string>()
  for (const r of input.reviewers) {
    if (r.trim().length === 0 || r.length > 120) return 'bad-reviewer'
    if (seen.has(r)) return 'duplicate-reviewer'
    seen.add(r)
  }
  if (input.note && input.note.length > MAX_REVIEW_NOTE) return 'note-too-long'
  if (input.dueDate && !isDueDate(input.dueDate)) return 'bad-due-date'
  return null
}

/**
 * The state the votes add up to (PGS-461 rules 4 and 5): a request for changes wins at once, all
 * approvals approve, anything else is still open. A canceled review stays canceled.
 */
export function reviewStateFor(
  votes: readonly Pick<PageReviewVoteRow, 'vote'>[],
  current: PageReviewState = 'open',
): PageReviewState {
  if (current === 'canceled') return 'canceled'
  if (votes.some((v) => v.vote === 'changes')) return 'changes'
  if (votes.length > 0 && votes.every((v) => v.vote === 'approve')) return 'approved'
  return 'open'
}

/** The page status a review state moves the page to, or null when it leaves the status alone. */
export function statusForReview(state: PageReviewState): 'in-review' | 'approved' | null {
  if (state === 'open') return 'in-review'
  if (state === 'approved') return 'approved'
  return null
}

/**
 * Whole days a review is past its due day, in the workspace's own day. Zero until the day ends, so
 * a review due today is not overdue yet (PGS-462 rule 3).
 */
export function overdueDays(dueDate: string | null, today: string): number {
  if (!dueDate || !isDueDate(dueDate) || !isDueDate(today)) return 0
  const ms = Date.parse(`${today}T00:00:00Z`) - Date.parse(`${dueDate}T00:00:00Z`)
  return Math.max(0, Math.floor(ms / 86_400_000))
}

/** A vote is flagged when the page changed after the request and the vote was cast before the change (rule 6). */
export function approvalsFlagged(input: {
  votes: readonly PageReviewVoteRow[]
  pageUpdatedAt: number
  requestedPageUpdatedAt: number
}): boolean {
  if (input.pageUpdatedAt <= input.requestedPageUpdatedAt) return false
  return input.votes.some(
    (v) => v.vote === 'approve' && v.votedAt !== null && v.votedAt < input.pageUpdatedAt,
  )
}

/** Reminders for a pending reviewer: the day before and the due day at 09:00 (PGS-462 rule 2). */
export function reminderDays(dueDate: string): { before: string; on: string } | null {
  if (!isDueDate(dueDate)) return null
  const before = new Date(Date.parse(`${dueDate}T00:00:00Z`) - 86_400_000)
  return { before: before.toISOString().slice(0, 10), on: dueDate }
}
