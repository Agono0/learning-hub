/**
 * Reporting a listed item (spec SOC-707). A report goes to the same queue as a review with a reason
 * from a fixed list, one report per person per item that an update replaces rather than duplicates.
 * Three open reports hide the item from search until a review decides, the author hears that the
 * item is under review and never who reported it, and reporting itself deletes nothing.
 */
export const REPORT_REASONS = [
  'wrong_answers',
  'copied_content',
  'offensive',
  'spam',
  'other',
] as const
export type ReportReason = (typeof REPORT_REASONS)[number]

export type ReportError =
  | { code: 'bad_reason' }
  | { code: 'note_required' }
  | { code: 'too_many_unfounded'; limit: number; windowDays: number }
  | { code: 'not_moderator' }
  | { code: 'already_closed' }

/** Three open reports hide an item from search until a review decides. */
export const HIDE_THRESHOLD = 3

/** Ten unfounded reports in 30 days and reporting pauses for that person. */
export const UNFOUNDED_LIMIT = 10
export const UNFOUNDED_WINDOW_DAYS = 30

export function validReason(reason: string): reason is ReportReason {
  return (REPORT_REASONS as readonly string[]).includes(reason)
}

/** `other` needs a line of text, because nothing else says what the problem is. */
export function noteRequired(reason: ReportReason): boolean {
  return reason === 'other'
}

export function checkReport(input: {
  reason: string
  note?: string | null
}): { ok: true } | { ok: false; error: ReportError } {
  if (!validReason(input.reason)) return { ok: false, error: { code: 'bad_reason' } }
  if (noteRequired(input.reason) && !(input.note ?? '').trim()) {
    return { ok: false, error: { code: 'note_required' } }
  }
  return { ok: true }
}

/** One report per person per item: reporting again replaces the first instead of adding another. */
export function isUpdate(existingReport: boolean): boolean {
  return existingReport
}

/** Open reports hide the item once there are three of them. */
export function shouldHide(openReports: number): boolean {
  return openReports >= HIDE_THRESHOLD
}

/** The author is told the item is under review, and never who reported it. */
export function authorNotice(openReports: number): 'under_review' | null {
  return shouldHide(openReports) ? 'under_review' : null
}

/** A reporter's identity reaches reviewers and nobody else. */
export function reporterVisibleTo(viewer: 'reviewer' | 'author' | 'copier'): boolean {
  return viewer === 'reviewer'
}

/** Repeated unfounded reports pause reporting for that person; the refusal names the limit. */
export function unfoundedRefusal(
  recentUnfounded: number,
): { ok: true } | { ok: false; error: ReportError } {
  return recentUnfounded < UNFOUNDED_LIMIT
    ? { ok: true }
    : {
        ok: false,
        error: {
          code: 'too_many_unfounded',
          limit: UNFOUNDED_LIMIT,
          windowDays: UNFOUNDED_WINDOW_DAYS,
        },
      }
}

/** A report never changes an item's state; only a review decision does. */
export function reportChangesItemState(): false {
  return false
}
