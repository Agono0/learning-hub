/**
 * A date block (DSG-14300..14304).
 *
 * The block holds one day, stored as plain text in the page's body with no time and no moment, so a
 * device clock, a timezone change or a move to another calendar never shifts it. The app fills in no
 * day of its own: a new block starts empty and an empty block shows nothing at all. The day is drawn
 * in the page's own language, with the month as a word where that language writes one, the same
 * digits the screen uses, and no weekday. The block repeats nothing, reminds nobody, never reaches a
 * calendar and is never counted in the page's numbers.
 */
import { formatDate } from '../i18n'

/** The earliest year the picker offers (DSG-14301.5). */
export const DATE_MIN_YEAR = 1900

/** The latest year the picker offers (DSG-14301.5). */
export const DATE_MAX_YEAR = 2200

/** The one sentence the help gives about a date block (DSG-14304.7). */
export const DATE_HELP_KEY = 'designer.date.help'

/** The block's own name in the block kind picker. */
export const DATE_LABEL_KEY = 'designer.date.label'

/** The control that opens the picker on an empty block. */
export const DATE_PICK_KEY = 'designer.date.pick'

export const DATE_PREV_MONTH_KEY = 'designer.date.prevMonth'

export const DATE_NEXT_MONTH_KEY = 'designer.date.nextMonth'

/** A day as a person reads it, with the month counted from one. */
export interface DayParts {
  year: number
  month: number
  day: number
}

/** The keys the picker answers to (DSG-14301.4). */
export type DayKey =
  'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Home' | 'End' | 'PageUp' | 'PageDown'

const RTL_LANGUAGES = /^(ar|fa|he|ur|ps|sd|ug|yi)\b/i
const DAY_TEXT = /^(\d{4})-(\d{2})-(\d{2})$/

/** True when the language writes right to left, which decides the day's own direction. */
export function isRtlLanguage(locale: string): boolean {
  return RTL_LANGUAGES.test(locale.trim())
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/** A day as the block stores it: text, no time, no moment (DSG-14303.2). */
export function dayText(parts: DayParts): string {
  return `${String(parts.year).padStart(4, '0')}-${pad(parts.month)}-${pad(parts.day)}`
}

/**
 * Reads a stored day. A day the app cannot read, or one outside the years the app supports, reads as
 * no day at all: the block shows nothing rather than a repaired guess.
 */
export function parseDay(value: string | null | undefined): DayParts | null {
  if (!value) return null
  const match = DAY_TEXT.exec(value.trim())
  if (!match) return null
  const parts = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) }
  if (parts.month < 1 || parts.month > 12) return null
  if (parts.day < 1 || parts.day > daysInMonth(parts.year, parts.month)) return null
  if (parts.year < DATE_MIN_YEAR || parts.year > DATE_MAX_YEAR) return null
  return parts
}

/** The day a picker opens on: the block's own month, or today's when the block holds no day. */
export function monthOf(
  day: string | null | undefined,
  today: DayParts,
): { year: number; month: number } {
  const parts = parseDay(day)
  return parts ? { year: parts.year, month: parts.month } : { year: today.year, month: today.month }
}

/**
 * Draws the day in the page's own language: the month as a word where the language writes one, the
 * page's digits, no weekday, and no shift by any offset (DSG-14302.1..6, DSG-14303.1).
 */
export function formatDay(day: string, locale: string, numerals?: string | null): string | null {
  const parts = parseDay(day)
  if (!parts) return null
  // A day is read as a calendar day at UTC, never as a moment in the device's own zone.
  const instant = new Date(Date.UTC(parts.year, parts.month - 1, parts.day))
  return formatDate(instant, locale, { timeZone: 'UTC' }, numerals)
}

/** The first weekday of the page's language (DSG-14301 Arabic note). */
export function weekStartOf(locale: string): number {
  const language = locale.trim().toLowerCase().split(/[-_]/)[0]
  if (language === 'ar' || language === 'he' || language === 'fa') return 6
  if (language === 'en' || language === 'ja' || language === 'ko' || language === 'zh') return 0
  return 1
}

/** The month before or after, held inside the years the app supports. */
export function stepMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const zero = year * 12 + (month - 1) + delta
  const nextYear = Math.floor(zero / 12)
  const nextMonth = (zero % 12) + 1
  const clampedYear = Math.min(DATE_MAX_YEAR, Math.max(DATE_MIN_YEAR, nextYear))
  if (clampedYear !== nextYear)
    return { year: clampedYear, month: clampedYear === DATE_MIN_YEAR ? 1 : 12 }
  return { year: clampedYear, month: nextMonth }
}

/**
 * The picker's month as weeks of seven, with empty leading cells so the first weekday of the page's
 * language sits in the first column. Days outside the supported years are left out entirely.
 */
export function monthCells(year: number, month: number, weekStart: number): Array<DayParts | null> {
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() - weekStart + 7) % 7
  const total = daysInMonth(year, month)
  const cells: Array<DayParts | null> = []
  for (let i = 0; i < lead; i += 1) cells.push(null)
  for (let d = 1; d <= total; d += 1) cells.push({ year, month, day: d })
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

function addDays(parts: DayParts, delta: number): DayParts | null {
  const instant = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + delta))
  const next = {
    year: instant.getUTCFullYear(),
    month: instant.getUTCMonth() + 1,
    day: instant.getUTCDate(),
  }
  return next.year < DATE_MIN_YEAR || next.year > DATE_MAX_YEAR ? null : next
}

/**
 * Where the keyboard lands from a day (DSG-14301.4): arrows move by a day or a week and cross the
 * month edge on their own, Home and End go to the month's first and last day, and Page Up and Page
 * Down move a month keeping the day where that month has it. A move past the supported years stays
 * where it was, so the cursor never leaves the calendar.
 */
export function moveDay(
  day: string,
  key: DayKey,
  weekStart: number,
  direction: 'ltr' | 'rtl' = 'ltr',
): string {
  const parts = parseDay(day)
  if (!parts) return day
  // An Arabic week runs right to left, so the arrow that walks forward is the left one.
  const physical: DayKey =
    direction === 'rtl' && key === 'ArrowLeft'
      ? 'ArrowRight'
      : direction === 'rtl' && key === 'ArrowRight'
        ? 'ArrowLeft'
        : key
  const column =
    (new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay() - weekStart + 7) % 7
  let next: DayParts | null = parts
  switch (physical) {
    case 'ArrowLeft':
      next = addDays(parts, -1)
      break
    case 'ArrowRight':
      next = addDays(parts, 1)
      break
    case 'ArrowUp':
      next = addDays(parts, -7)
      break
    case 'ArrowDown':
      next = addDays(parts, 7)
      break
    case 'Home':
      next = addDays(parts, -column)
      break
    case 'End':
      next = addDays(parts, 6 - column)
      break
    case 'PageUp':
    case 'PageDown': {
      const target = stepMonth(parts.year, parts.month, key === 'PageUp' ? -1 : 1)
      const last = daysInMonth(target.year, target.month)
      next = { year: target.year, month: target.month, day: Math.min(parts.day, last) }
      break
    }
  }
  return next ? dayText(next) : day
}

export interface DateBlockView {
  /** The day the block holds, or null when it holds none. */
  day: string | null
  /** The day as the page reads it, or null on an empty block. */
  text: string | null
  /** The day's own direction: an Arabic day runs right to left, a Latin day keeps its own way. */
  dir: 'ltr' | 'rtl'
  /** The control that opens the picker, shown on every state of the block. */
  pickKey: string
  /** An empty block shows no line about being empty (DSG-14300.7). */
  notice: null
  /** A day is one day: the block never repeats it (DSG-14304.1). */
  repeats: false
  /** The block holds no time of day and never shows one (DSG-14300.5). */
  time: null
  /** The block is not counted in the page's own numbers (DSG-14300.6). */
  counts: false
}

/** DSG-14300, DSG-14302 and DSG-14304: what a page draws for a date block. */
export function dateBlockView(input: {
  day: string | null | undefined
  locale: string
  numerals?: string | null
}): DateBlockView {
  const parts = parseDay(input.day)
  return {
    day: parts ? dayText(parts) : null,
    text: parts ? formatDay(dayText(parts), input.locale, input.numerals) : null,
    dir: isRtlLanguage(input.locale) ? 'rtl' : 'ltr',
    pickKey: DATE_PICK_KEY,
    notice: null,
    repeats: false,
    time: null,
    counts: false,
  }
}

/** The month a picker shows at its top: its name in the page's language, and its year. */
export function monthLabel(
  year: number,
  month: number,
  locale: string,
  numerals?: string | null,
): string {
  return formatDate(
    new Date(Date.UTC(year, month - 1, 1)),
    locale,
    // The month and its year, not a whole date: `formatDate` replaces its default when a caller
    // names a calendar field, so the shape this label wants is spelled out.
    { timeZone: 'UTC', year: 'numeric', month: 'long' },
    numerals,
  )
}

/** The seven weekday names the picker writes above its weeks, starting on the page's first day. */
export function weekdayLabels(locale: string, weekStart: number): string[] {
  const formatter = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
  return Array.from({ length: 7 }, (_, index) =>
    formatter.format(new Date(Date.UTC(2021, 0, 3 + ((weekStart + index) % 7)))),
  )
}

/** One day of a month, written out for a reader and for a day cell's name. */
export function dayLabel(
  year: number,
  month: number,
  day: number,
  locale: string,
  numerals?: string | null,
): string {
  return formatDay(dayText({ year, month, day }), locale, numerals) ?? ''
}
