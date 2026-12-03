/**
 * Calendar-day arithmetic and date wording (TZN-001).
 *
 * Three jobs, all of them about days a person reads rather than moments a clock measures.
 *
 * 1. A calendar day is a day, not an instant. A due date with no time must never shift because the
 *    device sits in another zone, so days are handled as `YYYY-MM-DD` keys and every difference is
 *    counted in UTC (TZN-001.3).
 * 2. Within a week, a day is said in the reader's own words ("today", "in 3 days"); beyond it the
 *    caller shows the full date instead of a vague relative phrase (TZN-001.2).
 * 3. A screen reader gets the full spoken date, and an event in another zone shows both times with
 *    each zone named (TZN-001.4, TZN-001.5).
 *
 * Existing owners this module builds on and does not replace: `./index` keeps `formatDate`,
 * `formatTime` and `formatNumber` for plain header dates and times, and `./format-options` owns the
 * numbering system, which is why every formatter here goes through `withNumberingSystem`. The
 * designer date block keeps its own stricter year window and picker in `../blocks/date`; this module
 * only needs to know that a key names a real calendar day.
 */
import { withNumberingSystem, type NumeralPreference } from './format-options'

/** A day as a calendar writes it, with the month counted from one. */
export interface CalendarDay {
  year: number
  month: number
  day: number
}

/** How far a day can be from today and still be said in relative words (TZN-001.2). */
export const RELATIVE_DAY_WINDOW = 7

const DAY_TEXT = /^(\d{4})-(\d{2})-(\d{2})$/
const MS_PER_DAY = 86_400_000

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/**
 * Reads a stored day key. A day the app cannot read, or one the calendar does not have (February
 * 30), reads as no day at all: callers show nothing rather than a repaired guess.
 */
export function parseCalendarDay(value: string | null | undefined): CalendarDay | null {
  if (!value) return null
  const match = DAY_TEXT.exec(value.trim())
  if (!match) return null
  const day = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
  if (day.month < 1 || day.month > 12) return null
  if (day.day < 1 || day.day > daysInMonth(day.year, day.month)) return null
  return day
}

/** The key a day is stored under, zero padded so keys sort as days do. */
export function calendarDayKey(day: CalendarDay): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${String(day.year).padStart(4, '0')}-${pad(day.month)}-${pad(day.day)}`
}

/**
 * Whole days from `otherDayKey` to `dayKey`, positive when `dayKey` is later. Both days are read at
 * UTC midnight, so no zone offset and no daylight-saving hour can move the answer (TZN-001.3).
 * Returns null when either key is not a real day.
 */
export function calendarDayDiff(
  dayKey: string | null | undefined,
  otherDayKey: string | null | undefined,
): number | null {
  const day = parseCalendarDay(dayKey)
  const other = parseCalendarDay(otherDayKey)
  if (!day || !other) return null
  const a = Date.UTC(day.year, day.month - 1, day.day)
  const b = Date.UTC(other.year, other.month - 1, other.day)
  return Math.round((a - b) / MS_PER_DAY)
}

/** How a day relates to today, before any words are chosen for it. */
export type RelativeDayKind = 'today' | 'tomorrow' | 'yesterday' | 'past' | 'future' | 'absolute'

export interface RelativeDay {
  kind: RelativeDayKind
  /** Signed whole days from today; negative in the past. */
  days: number
}

/**
 * Classifies a day against today. `absolute` means the day is further than a week away in either
 * direction, so the caller shows the date itself rather than "in 40 days".
 */
export function relativeDayKind(
  dayKey: string | null | undefined,
  todayKey: string | null | undefined,
): RelativeDay | null {
  const days = calendarDayDiff(dayKey, todayKey)
  if (days === null) return null
  if (Math.abs(days) > RELATIVE_DAY_WINDOW) return { kind: 'absolute', days }
  if (days === 0) return { kind: 'today', days }
  if (days === 1) return { kind: 'tomorrow', days }
  if (days === -1) return { kind: 'yesterday', days }
  return { kind: days < 0 ? 'past' : 'future', days }
}

/**
 * The day in the reader's own words, or null when it is too far away to be worth a relative phrase
 * and the caller should show the full date instead (TZN-001.2).
 *
 * The wording comes from `Intl.RelativeTimeFormat` with `numeric: 'auto'`, so English says "today"
 * and "tomorrow" rather than "in 0 days", and Arabic says its own words with the digits the screen
 * uses. No catalog entry is needed because no sentence is assembled here.
 */
export function relativeDayText(
  dayKey: string | null | undefined,
  todayKey: string | null | undefined,
  locale: string,
  numerals?: NumeralPreference | string | null,
): string | null {
  const relative = relativeDayKind(dayKey, todayKey)
  if (!relative || relative.kind === 'absolute') return null
  const format = new Intl.RelativeTimeFormat(withNumberingSystem(locale, numerals), {
    numeric: 'auto',
  })
  return format.format(relative.days, 'day')
}

/** A moment as a screen reader should hear it: weekday, full date, time and zone (TZN-001.5). */
export interface SpokenDateOptions {
  /** The zone the moment is shown in. Omitted means the device's own zone. */
  timeZone?: string
  numerals?: NumeralPreference | string | null
}

/**
 * The full spoken date for an `aria-label` or a visually hidden line. It names the weekday, the
 * month and the zone, because "12/3" read aloud is ambiguous and a bare time hides which zone it is
 * in. Returns null when the platform refuses the zone, so a bad setting cannot take a screen down.
 */
export function spokenDateTime(
  date: Date,
  locale: string,
  options: SpokenDateOptions = {},
): string | null {
  if (Number.isNaN(date.getTime())) return null
  try {
    return new Intl.DateTimeFormat(withNumberingSystem(locale, options.numerals), {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: options.timeZone,
      timeZoneName: 'short',
    }).format(date)
  } catch {
    return null
  }
}

/** A moment in the two zones that matter, each one named. */
export interface DualZoneTimes {
  /** The time where the reader is, or where the event belongs. */
  primary: string
  /** The same moment in the other zone, shown only when the two differ. */
  other: string
}

export interface DualZoneOptions {
  primaryZone: string
  otherZone: string
  numerals?: NumeralPreference | string | null
}

function zonedTime(
  date: Date,
  locale: string,
  timeZone: string,
  numerals?: NumeralPreference | string | null,
): string {
  return new Intl.DateTimeFormat(withNumberingSystem(locale, numerals), {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
    timeZoneName: 'short',
  }).format(date)
}

/**
 * Both times for an event that happens in another zone, each carrying its zone name (TZN-001.4).
 * Returns null when the two zones are the same, because one time said twice is noise, and when
 * either zone is one the platform refuses.
 */
export function dualZoneTimes(
  date: Date,
  locale: string,
  options: DualZoneOptions,
): DualZoneTimes | null {
  if (Number.isNaN(date.getTime())) return null
  if (!options.primaryZone || !options.otherZone) return null
  if (options.primaryZone === options.otherZone) return null
  try {
    return {
      primary: zonedTime(date, locale, options.primaryZone, options.numerals),
      other: zonedTime(date, locale, options.otherZone, options.numerals),
    }
  } catch {
    return null
  }
}
