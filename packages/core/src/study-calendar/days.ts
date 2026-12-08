/**
 * Study-calendar day arithmetic (spec 19.4, CAL-004).
 *
 * A calendar surface has to answer "which day is this?" in the learner's own
 * zone, shifted by the day-start hour. The schedule timeline answered it with a
 * UTC date prefix (`new Date().toISOString().slice(0, 10)`), so for a learner at
 * UTC+2 at 00:30 the first row was the UTC day - yesterday - and work missed
 * yesterday was drawn as today's; west of UTC the error runs the other way and
 * today's work is already counted as overdue.
 *
 * Nothing here reads a clock: the caller passes the instant.
 *
 * Three rules:
 * - 1. A day key comes from `dayKeyInZone` with the day-start hour, never from
 *   a UTC prefix.
 * - 2. A range of day keys is calendar arithmetic on the key, so a daylight
 *   change cannot skip a day or produce one twice.
 * - 3. A minute of the study day counts from the day-start hour: with a 04:00
 *   boundary, 01:00 is minute 21:00 of the previous study day, not 01:00.
 */
import {
  addDaysToDayKey,
  clampDayStartHour,
  dayKeyInZone,
  parseDayKey,
  wallClockInZone,
} from '../time-prefs/zone'

/** Most days one calendar read may ask for. Beyond this a "day" stops being a day on a screen. */
export const MAX_CALENDAR_DAYS = 90

/** Minutes in a wall-clock day. A daylight day is 23 or 25 hours long; see `minuteOfStudyDay`. */
export const MINUTES_PER_DAY = 24 * 60

/**
 * The study day an instant belongs to (rule 1). `zone` must be a valid IANA id;
 * a caller that may hold a stored, unvalidated value resolves it first.
 */
export function studyDayKey(at: Date, zone: string, dayStartHour = 0): string {
  return dayKeyInZone(at, zone, dayStartHour)
}

/**
 * `count` day keys starting at `today`, in order (rule 2). An unusable day key
 * or count is an error, never clamped: a caller that asked for 400 days gets a
 * refusal rather than a silently shorter calendar.
 */
export function studyDayKeys(today: string, count: number): string[] {
  if (!parseDayKey(today)) throw new RangeError(`bad day key: ${today}`)
  if (!Number.isInteger(count) || count < 1 || count > MAX_CALENDAR_DAYS) {
    throw new RangeError(`day count must be 1..${MAX_CALENDAR_DAYS}: ${count}`)
  }
  const out: string[] = []
  for (let i = 0; i < count; i++) out.push(addDaysToDayKey(today, i))
  return out
}

/**
 * Minutes since the study day began (rule 3), 0 to 1439 on a wall clock. On the
 * 25-hour day of a daylight change the wall clock still reads 00:00-23:59, so
 * the last hour of the day repeats a minute value; a caller comparing "now"
 * with a block's minute is comparing wall clock with wall clock, which is what
 * the learner reads on their own clock.
 */
export function minuteOfStudyDay(at: Date, zone: string, dayStartHour = 0): number {
  const start = clampDayStartHour(dayStartHour) * 60
  const wall = wallClockInZone(at, zone)
  const minute = wall.hour * 60 + wall.minute
  return minute < start ? minute + MINUTES_PER_DAY - start : minute - start
}

/** The wall minute a study-day minute falls on, wrapped into a day. */
export function studyMinuteToWallMinute(minute: number, dayStartHour = 0): number {
  const start = clampDayStartHour(dayStartHour) * 60
  return (((minute + start) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY
}

/**
 * `HH:MM` for a minute of the study day, so a block can be labelled with its own wall time.
 *
 * This is the value form, for a caller that needs the string rather than the text on a screen. A
 * surface writes the reader's digits by passing the wall minute to the app clock instead:
 * `formatAppClock(studyMinuteToWallMinute(startMinute, dayStartHour))`.
 */
export function hhmmOfStudyMinute(minute: number, dayStartHour = 0): string {
  const wall = studyMinuteToWallMinute(minute, dayStartHour)
  const h = Math.floor(wall / 60)
  const m = wall % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}
