/**
 * Honest reporting for long sessions (spec 08 file 17, AMB-1706). Real minutes,
 * counted once, with no path that inflates a number by hand.
 */

import type { DaySlice } from './day-boundary'

/** Rule 1: minutes are floored, never rounded up per session. */
export function focusedMinutes(focusedSeconds: number): number {
  return Math.floor(Math.max(0, focusedSeconds) / 60)
}

/** Rule 1: a total sums the floored minutes. */
export function totalMinutes(sessions: number[]): number {
  return sessions.reduce((sum, seconds) => sum + focusedMinutes(seconds), 0)
}

/** Rule 2: two days in the totals, one day in the streak. */
export function countedDays(slices: DaySlice[]): { days: number; streakDays: number } {
  return {
    days: new Set(slices.map((slice) => slice.day)).size,
    streakDays: slices.length > 0 ? 1 : 0,
  }
}

/** Rule 3: the longest session uses actual minutes and names its date. */
export function longestSession(
  sessions: { day: string; seconds: number }[],
): { day: string; minutes: number } | null {
  let best: { day: string; minutes: number } | null = null
  for (const session of sessions) {
    const minutes = focusedMinutes(session.seconds)
    if (best === null || minutes > best.minutes) best = { day: session.day, minutes }
  }
  return best
}

/** Rule 4: overtime appears in totals and is labelled, never added twice. */
export function totalWithOvertime(plannedMinutes: number, overtimeMinutes: number): number {
  return plannedMinutes + overtimeMinutes
}

/** Rule 5: an interrupted session contributes its checkpointed minutes once. */
export function interruptedContribution(checkpointedSeconds: number): number {
  return focusedMinutes(checkpointedSeconds)
}

/** Rule 6: there is no manual edit of a session record. */
export function manualEditAvailable(): false {
  return false
}

/** Rule 7: the stats screen says in one line how minutes are counted. */
export const COUNTING_STATEMENT =
  'Minutes are counted from the time the timer ran, rounded down to the minute.'
