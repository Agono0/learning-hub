/**
 * A review's due date (spec 18/36 CMT-007).
 *
 * A due date is a calendar day in the review's own time zone, not an instant: "due Friday" is
 * Friday where the document lives, and a reviewer in another zone sees the same Friday. Reminders
 * go only to reviewers who asked for them, only while the review is unfinished, and never inside
 * quiet hours - a due date that arrives at three in the morning is a due date people turn off.
 */
export interface DueReviewer {
  id: string
  name: string
  /** A reviewer who asked for reminders; the due date alone does not subscribe anyone. */
  optedIn: boolean
  /** Set once this reviewer is done, which stops their reminders. */
  doneAt: string | null
}

export interface QuietHours {
  /** Minutes after local midnight, inclusive. */
  startMinute: number
  /** Minutes after local midnight, exclusive; a window that wraps past midnight is allowed. */
  endMinute: number
}

export interface ReviewDue {
  /** ISO instant the review is due at, which is the end of the due day in its zone. */
  dueAt: string
  timeZone: string
  reviewers: DueReviewer[]
}

const DATE_FORMAT_CACHE = new Map<string, Intl.DateTimeFormat>()

function dateFormat(timeZone: string): Intl.DateTimeFormat {
  const cached = DATE_FORMAT_CACHE.get(timeZone)
  if (cached) return cached
  const format = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  DATE_FORMAT_CACHE.set(timeZone, format)
  return format
}

/** The calendar day an instant falls on, in a zone, as `YYYY-MM-DD`. Null when the zone is invalid. */
export function localDate(iso: string, timeZone: string): string | null {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return null
  try {
    return dateFormat(timeZone).format(at)
  } catch {
    return null
  }
}

/** Minutes after local midnight for an instant in a zone. Null when the instant or zone is bad. */
export function localMinute(iso: string, timeZone: string): number | null {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return null
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(at)
    const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? NaN)
    const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? NaN)
    if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null
    return hour * 60 + minute
  } catch {
    return null
  }
}

function dayNumber(date: string): number {
  const [year, month, day] = date.split('-').map(Number)
  return Date.UTC(year, month - 1, day) / 86_400_000
}

/** Whole calendar days from now to the due day, in the review's zone. Negative when overdue. */
export function daysUntil(due: ReviewDue, nowIso: string): number | null {
  const dueDay = localDate(due.dueAt, due.timeZone)
  const today = localDate(nowIso, due.timeZone)
  if (!dueDay || !today) return null
  return dayNumber(dueDay) - dayNumber(today)
}

export type DueLabelKey =
  'review.due.overdue' | 'review.due.today' | 'review.due.tomorrow' | 'review.due.inDays'

export function dueLabelKey(days: number): DueLabelKey {
  if (days < 0) return 'review.due.overdue'
  if (days === 0) return 'review.due.today'
  if (days === 1) return 'review.due.tomorrow'
  return 'review.due.inDays'
}

/** True when an instant falls inside the quiet window, including a window that wraps midnight. */
export function inQuietHours(nowIso: string, timeZone: string, quiet: QuietHours | null): boolean {
  if (!quiet) return false
  const minute = localMinute(nowIso, timeZone)
  if (minute === null) return false
  const { startMinute, endMinute } = quiet
  if (startMinute === endMinute) return false
  if (startMinute < endMinute) return minute >= startMinute && minute < endMinute
  return minute >= startMinute || minute < endMinute
}

export type ReminderResult =
  { ok: true; reviewerIds: string[] } | { ok: false; reason: 'quiet-hours' | 'finished' }

/**
 * Who to remind now. Only reviewers who opted in, and nobody once they are done; the whole list is
 * held back inside quiet hours rather than delivered late, so the caller can retry after the window.
 */
export function reminders(
  due: ReviewDue,
  nowIso: string,
  opts: { quiet?: QuietHours | null; shared: boolean },
): ReminderResult {
  if (!opts.shared) return { ok: true, reviewerIds: [] }
  const pending = due.reviewers.filter((reviewer) => reviewer.optedIn && reviewer.doneAt === null)
  if (pending.length === 0) return { ok: false, reason: 'finished' }
  if (inQuietHours(nowIso, due.timeZone, opts.quiet ?? null)) {
    return { ok: false, reason: 'quiet-hours' }
  }
  return { ok: true, reviewerIds: pending.map((reviewer) => reviewer.id) }
}

/** Mark one reviewer done; done stops their reminders and leaves everyone else's alone. */
export function markDone(due: ReviewDue, reviewerId: string, at: string): ReviewDue {
  return {
    ...due,
    reviewers: due.reviewers.map((reviewer) =>
      reviewer.id === reviewerId ? { ...reviewer, doneAt: at } : reviewer,
    ),
  }
}

export interface DueStatus {
  days: number | null
  done: number
  outstanding: number
  finished: boolean
}

export function dueStatus(due: ReviewDue, nowIso: string): DueStatus {
  const done = due.reviewers.filter((reviewer) => reviewer.doneAt !== null).length
  const outstanding = due.reviewers.length - done
  return {
    days: daysUntil(due, nowIso),
    done,
    outstanding,
    finished: due.reviewers.length > 0 && outstanding === 0,
  }
}
