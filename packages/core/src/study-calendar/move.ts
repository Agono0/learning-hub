/**
 * Moving a session out of an overlap.
 *
 * A badge that only says "these two collide" leaves the learner to work out
 * which one to move and to what. The move offered here is the smallest one that
 * keeps the work on the calendar: the later session goes to the next day at its
 * own wall time, so a 10:00 session stays a 10:00 session.
 *
 * Two rules:
 * - 1. The wall time is kept, not the UTC offset. A move across a daylight change
 *   still starts at the same hour by the learner's own clock, which is the hour
 *   they read when they agreed to it.
 * - 2. The next day is the day after the session's own day, whatever the caller's
 *   clock says. Moving is not "later today": an overlap is two sessions at one
 *   time, and the day after is the first day that cannot collide with it.
 */
import {
  addDaysToDayKey,
  clampDayStartHour,
  instantFromWall,
  parseDayKey,
} from '../time-prefs/zone'
import type { TimedSession } from './blocks'
import { MINUTES_PER_DAY } from './days'

/** Where a session lands, and the due value that puts it there. */
export interface SessionMove {
  /** The ISO instant to write as the task's due value (the task keeps `dueWithTime`). */
  due: string
  /** The day the session lands on. */
  day: string
  /** The wall-clock `HH:MM` it keeps (rule 1). */
  time: string
}

/**
 * The wall time as `HH:MM`, for the `time` field a caller may pass on.
 *
 * It is a value, not text this tree prints: the schedule's rows format their own `startMinute`
 * through `formatAppClock`, and this string is Latin digits in every locale. A surface that ever
 * shows it takes the minute and formats it, the way the schedule does.
 */
function hhmm(wallMinute: number): string {
  return `${String(Math.floor(wallMinute / 60)).padStart(2, '0')}:${String(wallMinute % 60).padStart(2, '0')}`
}

/**
 * The same session on `toDay` at the same wall time (rule 1). A day that cannot
 * be read is refused rather than guessed.
 */
export function moveSessionToDay(
  session: TimedSession,
  toDay: string,
  zone: string,
  dayStartHour = 0,
): SessionMove {
  const start = clampDayStartHour(dayStartHour) * 60
  const raw = session.startMinute + start
  const wall = ((raw % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY
  const parts = parseDayKey(toDay)
  if (!parts) throw new RangeError(`bad day key: ${toDay}`)
  const at = instantFromWall(
    zone,
    parts.year,
    parts.month,
    parts.day,
    Math.floor(wall / 60),
    wall % 60,
  )
  return { due: at.toISOString(), day: toDay, time: hhmm(wall) }
}

/**
 * The next day's session with the same wall time (rules 1 and 2). A session with
 * an unreadable day is refused rather than moved to a guessed one.
 */
export function moveSessionToNextDay(
  session: TimedSession,
  zone: string,
  dayStartHour = 0,
): SessionMove {
  return moveSessionToDay(session, addDaysToDayKey(session.day, 1), zone, dayStartHour)
}
