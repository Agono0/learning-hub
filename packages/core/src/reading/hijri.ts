/**
 * Hijri and Gregorian dates in reading notes (spec 18/37 VRT-007).
 *
 * The conversion, the variants and the month names are already the platform's (`time-prefs/hijri` and
 * `time-prefs/zone`), and this module adds only what a reading note needs on top: a note is written at an instant, so
 * the reader's timezone decides which day it belongs to, and the calendar is a display choice over that one stored
 * day. Toggling the calendar therefore re-labels the note and never rewrites it, and the arithmetic stays in the one
 * place that already has the tests.
 */

import { dualDateLabel, hijriDateOf, hijriLabel, type HijriVariant } from '../time-prefs/hijri'
import { addDaysToDayKey, dayKeyInZone, parseDayKey } from '../time-prefs/zone'

export type CalendarChoice = 'gregorian' | 'hijri' | 'both'

/** The stored value is the instant, in UTC, whatever calendar is on screen. */
export function storedInstant(instant: Date): string {
  return instant.toISOString()
}

/**
 * The day a note belongs to. A note written at 21:30 UTC in Cairo belongs to the next day, which is the day the
 * reader was living in when they wrote it.
 */
export function noteDayKey(instant: Date, timeZone: string, dayStartHour = 0): string {
  return dayKeyInZone(instant, timeZone, dayStartHour)
}

/**
 * The date in the chosen calendar, in the reader's language. A Hijri display that is switched off, unsupported by the
 * runtime, or given a bad day falls back to the Gregorian label rather than to an empty line.
 */
export function formatNoteDate(
  instant: Date,
  options: {
    calendar?: CalendarChoice
    variant?: HijriVariant
    locale?: string
    timeZone?: string
    dayStartHour?: number
  } = {},
): string {
  const calendar = options.calendar ?? 'gregorian'
  const variant = options.variant ?? 'umalqura'
  const locale = options.locale ?? 'en'
  const timeZone = options.timeZone ?? 'UTC'
  const dayKey = noteDayKey(instant, timeZone, options.dayStartHour ?? 0)
  const { gregorian } = dualDateLabel(dayKey, 'off', locale)
  if (calendar === 'gregorian') return gregorian
  const hijri = hijriLabel(dayKey, variant, locale)
  if (hijri === null) return gregorian
  return calendar === 'hijri' ? hijri : `${hijri} · ${gregorian}`
}

/** Day names in the chosen language, Sunday first, so a note header never mixes two languages. */
export function dayNames(locale: string): string[] {
  const formatter = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' })
  // 2023-01-01 was a Sunday.
  return Array.from({ length: 7 }, (_, i) =>
    formatter.format(new Date(Date.UTC(2023, 0, 1 + i, 12))),
  )
}

/**
 * True on the last day of a Hijri month, which is the boundary a note's date can fall across. False when the Hijri
 * display is off, because with no Hijri date there is no boundary to report.
 */
export function isMonthEnd(
  instant: Date,
  timeZone: string,
  variant: HijriVariant = 'umalqura',
): boolean {
  const dayKey = noteDayKey(instant, timeZone)
  if (!parseDayKey(dayKey)) return false
  const today = hijriDateOf(dayKey, variant)
  const tomorrow = hijriDateOf(addDaysToDayKey(dayKey, 1), variant)
  if (!today || !tomorrow) return false
  return tomorrow.month !== today.month || tomorrow.year !== today.year
}
