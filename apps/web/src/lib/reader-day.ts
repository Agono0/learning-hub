/**
 * The reader's own day (day-boundary sweep, #2586).
 *
 * "Today" was answered three ways across the app: a literal zone
 * (`Africa/Cairo`), the UTC day (`toISOString().slice(0, 10)`), and, in two
 * places, the device's day done by hand. A day boundary decides whether a
 * notice counts as dismissed, whether a part is overdue, whether a streak
 * continues and which day an assignment is due, so a reader east or west of
 * whichever zone the code assumed gets the wrong answer for part of every
 * day - and never sees it, because the author's own day matches the
 * assumption.
 *
 * Every one of those call sites now asks this module instead:
 *
 *   - the zone is `calendar.timezone` when the reader set one, otherwise the
 *     zone the device reports (`detectDeviceZone`), never a literal;
 *   - the day start is `calendar.day-start-hour`, so a night learner whose day
 *     starts at 04:00 is still on yesterday's day at 01:30;
 *   - the key is built by `dayKeyInZone` in core, which asks `Intl` for the
 *     wall clock in the zone rather than doing offset arithmetic, so a
 *     daylight-change day cannot shift the key.
 *
 * The two settings are read straight out of device storage instead of through
 * `@/lib/settings-store`, and that is deliberate: the store imports the whole
 * settings registry, which reaches zod, and a module a dozen pages import for
 * a day key must not put ~175,000 module bytes on them (#2294 measures the same
 * chain from `settings-store`). The stored value is written by that store with
 * `JSON.stringify`, so the same shape is read back here, and the same
 * validation is applied: a value the registry would reject falls back to the
 * device, never to a literal.
 */
import {
  addDaysToDayKey,
  dayKeyInZone,
  detectDeviceZone,
  isValidZone,
  MAX_DAY_START_HOUR,
} from '@learning-hub/core/time-prefs/zone'

/** One stored setting as the settings store wrote it, or `undefined` when there is none. */
function storedSetting(id: string): unknown {
  if (typeof window === 'undefined') return undefined
  try {
    const raw = window.localStorage.getItem(id)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    // Blocked storage, or a value written by something else: the device zone and
    // midnight are the only honest answers left.
    return undefined
  }
}

/** The reader's IANA zone: the stored choice, else the device's, never a literal. */
export function readerZone(): string {
  const stored = storedSetting('calendar.timezone')
  return isValidZone(stored) ? stored : detectDeviceZone()
}

/** The hour the reader's day starts, 0..6 (`calendar.day-start-hour`). */
function readerDayStartHour(): number {
  const stored = storedSetting('calendar.day-start-hour')
  if (typeof stored !== 'number' || !Number.isFinite(stored)) return 0
  if (stored < 0 || stored > MAX_DAY_START_HOUR) return 0
  return Math.trunc(stored)
}

/** The `YYYY-MM-DD` key of the day the reader is living in, at `at` (default: now). */
export function readerDayKey(at: Date | number = new Date()): string {
  const instant = at instanceof Date ? at : new Date(at)
  return dayKeyInZone(instant, readerZone(), readerDayStartHour())
}

/** The reader's today. Same function as {@link readerDayKey}; named for the call site that means "now". */
export function readerTodayKey(): string {
  return readerDayKey(new Date())
}

/**
 * The reader's day, `days` calendar days from `at` (negative for earlier).
 *
 * Stepping is done on the day key itself, in the reader's zone, not by adding 24-hour slices: a
 * slice reaches an hour earlier in local time after a clock change and lands on the day before.
 * Same reasoning as the worklog's stepping, moved here so a page does not carry its own copy (#2905).
 */
export function readerDayKeyOffset(days: number, at: Date = new Date()): string {
  return addDaysToDayKey(readerDayKey(at), days)
}
