/**
 * Which seven days a weekly journal review covers (JRA-302). Pure: the caller passes the
 * instant and the offset, so the rule can be tested without a clock or a database.
 *
 * Offsets follow `Date.prototype.getTimezoneOffset()`: minutes behind UTC, so a user at UTC-5
 * sends 300 and a user at UTC+2 sends -120 (see `localDayKey` in `streaks.ts`).
 */
import { dayKey } from '../streaks'
import { isRealCalendarDay } from '../physio'

const DAY_MS = 86_400_000

/**
 * The Monday of the local day that `d` falls on, as a YYYY-MM-DD key.
 * The local day comes from the offset; the Monday is then found by plain date arithmetic on
 * that day key. The arithmetic must not apply the offset a second time: for a user west of
 * UTC that would move Monday back into Sunday.
 */
export function mondayOf(d: Date, tzOffsetMinutes = 0): string {
  const localDay = dayKey(d, tzOffsetMinutes)
  const dt = new Date(`${localDay}T00:00:00Z`)
  const shift = (dt.getUTCDay() + 6) % 7 // Mon = 0
  return new Date(dt.getTime() - shift * DAY_MS).toISOString().slice(0, 10)
}

export type WeekStartResult =
  | {
      ok: true
      /** The Monday the review starts on. */
      weekStart: string
      /** The day the caller asked for, or null when the caller sent nothing. */
      requested: string | null
      /** True when the requested day was not a Monday and was moved back to its Monday. */
      snapped: boolean
    }
  | { ok: false; error: string }

/**
 * Resolve the `weekStart` query (JRA-302). No value means this week's Monday. A real calendar
 * day that is not a Monday is snapped back to the Monday of its week, and the result says so.
 * A value that is not a real calendar day is refused, so a typo does not silently return
 * another week's data.
 */
export function resolveWeekStart(
  param: string | null,
  now: Date,
  tzOffsetMinutes = 0,
): WeekStartResult {
  if (!param) {
    return { ok: true, weekStart: mondayOf(now, tzOffsetMinutes), requested: null, snapped: false }
  }
  if (!isRealCalendarDay(param)) {
    return { ok: false, error: 'weekStart must be a real date in YYYY-MM-DD form' }
  }
  const weekStart = mondayOf(new Date(`${param}T12:00:00Z`), 0)
  return { ok: true, weekStart, requested: param, snapped: weekStart !== param }
}
