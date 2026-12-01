/**
 * Due dates and hard closes (spec 09 COL-1081). A due date carries a time and a zone, a turn in
 * after it is marked late rather than refused, a teacher may set a hard close that refuses, and
 * the comparison happens in UTC so a learner's device clock cannot move a deadline.
 */
export const DEFAULT_ZONE = 'UTC'
export const CLOSED_CODE = 'assignment_closed'

export type DeadlineState = 'open' | 'late' | 'closed'

/** Where a turn in lands: before the due date, after it, or past the hard close. */
export function deadlineState(input: {
  dueAtMs: number | null
  closesAtMs: number | null
  nowMs: number
}): DeadlineState {
  if (input.closesAtMs !== null && input.nowMs > input.closesAtMs) return 'closed'
  if (input.dueAtMs !== null && input.nowMs > input.dueAtMs) return 'late'
  return 'open'
}

/** True when `a` is later than `b`, compared as absolute instants (UTC). */
export function isAfterInUtc(aMs: number, bMs: number): boolean {
  return Date.UTC(1970, 0, 1, 0, 0, 0, aMs) > Date.UTC(1970, 0, 1, 0, 0, 0, bMs)
}

/** The instant a due date names, written in UTC so the zone beside it never shifts it. */
export function utcStamp(ms: number): string {
  return new Date(ms).toISOString().replace('.000Z', 'Z')
}

/** A due label for the UI: the instant in UTC with its zone named beside it. */
export function dueLabel(dueAtMs: number | null, zone: string | null): string | null {
  if (dueAtMs === null) return null
  return `${utcStamp(dueAtMs)} ${zone ?? DEFAULT_ZONE}`
}

/** A reopened submission gets a new time, so the record shows the later hand-in. */
export function reopenedTime(nowMs: number): number {
  return nowMs
}
