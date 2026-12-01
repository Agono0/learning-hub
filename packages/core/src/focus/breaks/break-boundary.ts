/**
 * Breaks that fall across a session end (spec 08 file 25, AMB-2504). A break
 * near the end is skipped, break time is capped in records, and nothing is
 * counted as missed.
 */

/** Rule 2: a break due this close to the planned end is skipped. */
export const SKIP_WITHIN_SECONDS = 120

/** Rule 4: break time is capped at this share of the session in records. */
export const BREAK_CAP_SHARE = 0.4

/** Rule 2: no break and no reminder when the boundary is too near the end. */
export function dueWithinBoundary(input: { secondsUntilPlannedEnd: number }): {
  takeBreak: boolean
  remind: boolean
} {
  if (input.secondsUntilPlannedEnd <= SKIP_WITHIN_SECONDS)
    return { takeBreak: false, remind: false }
  return { takeBreak: true, remind: true }
}

/** Rule 1: a session ending during a break closes the break at the end time. */
export function endDuringBreak(input: { sessionEndsAt: string }): {
  breakClosedAt: string
  sessionEndsNormally: true
} {
  return { breakClosedAt: input.sessionEndsAt, sessionEndsNormally: true }
}

/** Rule 3: only an open ended break extends a session past its planned end. */
export function extendsSession(input: { openEnded: boolean }): boolean {
  return input.openEnded
}

/** Rule 4: the capped split, with the excess recorded as away time. */
export function recordedSplit(input: { sessionSeconds: number; breakSeconds: number }): {
  breakSeconds: number
  awaySeconds: number
} {
  const cap = Math.floor(input.sessionSeconds * BREAK_CAP_SHARE)
  const counted = Math.min(input.breakSeconds, cap)
  return { breakSeconds: counted, awaySeconds: input.breakSeconds - counted }
}

/** Rule 5: an app close closes the break at the last recorded moment, not at reopen. */
export function afterAppClose(lastRecordedAt: string, reopenedAt: string): { closedAt: string } {
  void reopenedAt
  return { closedAt: lastRecordedAt }
}

/** Rule 6: ending during a break asks once. */
export function endingDuringBreak(): { asksOnce: boolean; options: string[] } {
  return { asksOnce: true, options: ['keep-session', 'discard-session'] }
}

/** Rule 7: a skipped break is recorded nowhere. */
export function recordsMissedBreak(): false {
  return false
}
