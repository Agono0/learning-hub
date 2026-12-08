'use client'

/**
 * App-side locale formatting (I18N-004/005, LAN-004): thin wrappers over the
 * core Intl helpers that resolve the active locale and calendar from the
 * settings store, so call sites never thread a locale prop through the tree.
 * A quantity follows the reader's numerals preference and an identifier stays Latin (spec 13.11);
 * the core helpers are what apply it.
 */

import { formatNumber } from '@learning-hub/core/i18n/format-options'
import {
  formatClockMinute,
  formatDate,
  formatElapsed,
  formatMinutes,
  formatTime,
} from '@learning-hub/core/i18n/format-dates'
import { formatPercent } from '@learning-hub/core/i18n/index'
import { readStoredSetting, useStoredSetting } from '@/lib/settings-store'

/**
 * Re-exported for `lib/count-format`, which formats a count for a reader whose locale is passed
 * in rather than read from the store. It comes from `i18n/format-options` and not the
 * `@learning-hub/core` barrel: the barrel's `i18n/index` imports the catalog registry at module
 * scope, and these helpers are reached by 65 files.
 */
export { formatNumber }

/** Active interface locale from `language.locale` (always registry-valid). */
export function currentLocale(): string {
  return readStoredSetting<string>('language.locale')
}

/**
 * Active numeral preference from `language.numerals` ('auto' | 'latn' | 'arab').
 *
 * Exported for `lib/count-format`, which formats a count for a reader whose locale is passed in
 * rather than read from the store: the numerals still belong to the reader.
 */
export function currentNumerals(): string {
  return readStoredSetting<string>('language.numerals')
}

/** Active calendar from `language.calendar` ('gregorian' | 'hijri'). */
function currentCalendar(): string {
  return readStoredSetting<string>('language.calendar')
}

export function formatAppNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return formatNumber(value, currentLocale(), options, currentNumerals())
}

/**
 * A fraction as a percentage, in the active locale and numeral preference.
 *
 * A percentage printed as `Math.round(x * 100)%` is Latin digits and a bare percent sign in every
 * locale: an Arabic reader who turned Arabic-Indic digits on sees the one number on the page in
 * another script, and the sign is the wrong one. `formatPercent` is the app's rule (whole numbers
 * unless the caller asks for digits, a dash for a non-finite value); this wrapper is how a call site
 * reaches it without threading the locale through the tree.
 */
export function formatAppPercent(fraction: number, options?: { fractionDigits?: number }): string {
  return formatPercent(fraction, currentLocale(), options, currentNumerals())
}

/**
 * A byte count with its unit, in the active locale and numeral preference.
 *
 * Every surface that showed a size grew its own helper, and each one printed Latin digits and a
 * hard-coded unit whatever the reader's numerals were set to. The unit steps stay (GB, MB, KB, B)
 * because a list of two files must be comparable; only the digits and the separator follow the
 * locale now.
 */
export function formatAppSize(bytes: number): string {
  const n = Number.isFinite(bytes) ? Math.max(0, bytes) : 0
  const steps: [string, number][] = [
    ['GB', 1024 * 1024 * 1024],
    ['MB', 1024 * 1024],
    ['KB', 1024],
  ]
  for (const [unit, size] of steps) {
    if (n >= size) {
      return `${formatNumber(n / size, currentLocale(), { maximumFractionDigits: 1 }, currentNumerals())} ${unit}`
    }
  }
  return `${formatNumber(n, currentLocale(), { maximumFractionDigits: 0 }, currentNumerals())} B`
}

export function formatAppMinutes(totalMinutes: number): string {
  return formatMinutes(totalMinutes, currentLocale(), currentNumerals())
}

/**
 * A wall-clock time from minutes since midnight, in the reader's digits: 555 -> "09:15" in English,
 * "٠٩:١٥" for an Arabic-Indic reader.
 *
 * The one clock a surface reaches for. Building `${hh}:${mm}` at the call site wrote Latin digits on
 * an Arabic screen, and `padStart` put a Western zero in front of a single Arabic-Indic digit.
 */
export function formatAppClock(minute: number): string {
  return formatClockMinute(minute, currentLocale(), currentNumerals())
}

/**
 * An elapsed time as a timer reads it (mm:ss, or h:mm:ss past an hour), in the reader's digits.
 * `{ padMinutes: false }` keeps an `m:ss` shape for a countdown that has always read that way.
 */
export function formatAppElapsed(seconds: number, options?: { padMinutes?: boolean }): string {
  return formatElapsed(seconds, currentLocale(), currentNumerals(), options)
}

export function formatAppDate(date: Date, options?: Intl.DateTimeFormatOptions): string {
  return formatAppDateTime(date, options)
}

export function formatAppTime(date: Date, options?: Intl.DateTimeFormatOptions): string {
  return formatTime(
    date,
    currentLocale(),
    {
      calendar: currentCalendar() === 'hijri' ? 'islamic-umalqura' : 'gregory',
      ...options,
    },
    currentNumerals(),
  )
}

/** Dates carry the user's calendar choice (LAN-004): Hijri when selected. */
export function formatAppDateTime(date: Date, options?: Intl.DateTimeFormatOptions): string {
  return formatDate(
    date,
    currentLocale(),
    {
      calendar: currentCalendar() === 'hijri' ? 'islamic-umalqura' : 'gregory',
      ...options,
    },
    currentNumerals(),
  )
}

/**
 * Reactive variant for components: re-renders when `language.locale`,
 * `language.calendar` or `language.numerals` changes (all apply 'live' per the registry).
 */
export function useAppFormatters() {
  const locale = useStoredSetting<string>('language.locale')
  const calendar = useStoredSetting<string>('language.calendar')
  const numerals = useStoredSetting<string>('language.numerals')
  const cal = calendar === 'hijri' ? 'islamic-umalqura' : 'gregory'
  return {
    locale,
    calendar,
    numerals,
    number: (value: number, options?: Intl.NumberFormatOptions) =>
      formatNumber(value, locale, options, numerals),
    percent: (fraction: number, options?: { fractionDigits?: number }) =>
      formatPercent(fraction, locale, options, numerals),
    minutes: (totalMinutes: number) => formatMinutes(totalMinutes, locale, numerals),
    clock: (minute: number) => formatClockMinute(minute, locale, numerals),
    elapsed: (seconds: number) => formatElapsed(seconds, locale, numerals),
    date: (date: Date, options?: Intl.DateTimeFormatOptions) =>
      formatDate(date, locale, { calendar: cal, ...options }, numerals),
    time: (date: Date, options?: Intl.DateTimeFormatOptions) =>
      formatTime(date, locale, { calendar: cal, ...options }, numerals),
  }
}
