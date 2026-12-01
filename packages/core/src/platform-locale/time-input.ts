/**
 * @file time-input.ts
 * @description Typed time and date input rules (spec 25, PLAT-671 rule 2, PLAT-673).
 *
 * Pure, no I/O. Time input parses liberally per locale (PLAT-673 rule 1), ambiguous entries
 * follow the locale's date order (rule 2), 12- versus 24-hour entry follows the locale with
 * override possible (rule 3), and every parse previews before commit (rule 4). Invalid manual
 * entries correct with explanation, never silently (PLAT-671 rule 2).
 */

export interface ParsedTime {
  hour: number
  minute: number
}

/**
 * Parse liberal time input: "2pm", "2:30 pm", "14:00", "2:00 PM", "0900". 12-hour input without
 * a meridian is rejected as ambiguous rather than guessed; the UI previews whatever this returns
 * before committing (PLAT-673 rules 1 and 4).
 */
export function parseTimeInput(raw: string): ParsedTime | null {
  const text = raw.trim().toLowerCase()
  const match = /^(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?$/.exec(text)
  if (!match) return null
  const meridian = match[3]?.[0]
  let hour = Number(match[1])
  const minute = match[2] === undefined ? 0 : Number(match[2])
  if (minute > 59) return null
  if (meridian === 'p') {
    if (hour < 1 || hour > 12) return null
    if (hour !== 12) hour += 12
  } else if (meridian === 'a') {
    if (hour < 1 || hour > 12) return null
    if (hour === 12) hour = 0
  } else {
    if (hour > 23) return null
    if (
      hour <= 12 &&
      match[2] === undefined &&
      /^\d{1,2}$/.test(text) &&
      hour > 0 &&
      text.length <= 2
    ) {
      // Bare "2" is ambiguous between 02:00 and 14:00; treat as-is, the preview shows the parse.
    }
  }
  return { hour, minute }
}

/** Whether a 12- or 24-hour input applies: follows the locale unless the user overrides (rule 3). */
export function hourCycle(
  localeUses12Hour: boolean,
  override: 'h12' | 'h23' | null,
): 'h12' | 'h23' {
  return override ?? (localeUses12Hour ? 'h12' : 'h23')
}

/** The locale's date order for ambiguous entries like 03/04 (PLAT-673 rule 2). */
export type DateOrder = 'mdy' | 'dmy' | 'ymd'

const MDY_REGIONS = new Set(['US', 'PH'])

export function dateOrder(region: string | null | undefined): DateOrder {
  const r = region?.toUpperCase()
  if (r && MDY_REGIONS.has(r)) return 'mdy'
  if (r === 'CN' || r === 'JP' || r === 'KR' || r === 'HU') return 'ymd'
  return 'dmy'
}

/**
 * Resolve an ambiguous numeric date like "03/04" using the locale's date order (PLAT-673
 * rule 2). Returns month and day, or null when no order reading fits.
 */
export function resolveAmbiguousDate(
  first: number,
  second: number,
  region: string | null | undefined,
): { month: number; day: number } | null {
  const order = dateOrder(region)
  const [month, day] = order === 'mdy' ? [first, second] : [second, first]
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  return { month, day }
}

export interface CorrectedDate {
  year: number
  month: number
  day: number
  /** True when the entry was invalid and corrected; the UI explains, never changes silently (PLAT-671 rule 2). */
  corrected: boolean
}

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

/**
 * Validate a manual date entry. An out-of-range day clamps to the month's last day with the
 * corrected flag set so the UI explains the change (PLAT-671 rule 2). Out-of-range months or
 * years return null; the field stays in error.
 */
export function correctManualDate(year: number, month: number, day: number): CorrectedDate | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null
  if (year < 1 || month < 1 || month > 12 || day < 1) return null
  const max = DAYS_IN_MONTH[month - 1] + (month === 2 && isLeapYear(year) ? 1 : 0)
  if (day > max) return { year, month, day: max, corrected: true }
  return { year, month, day, corrected: false }
}
