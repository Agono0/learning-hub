'use client'

/**
 * App-side locale formatting (I18N-004/005, LAN-004): thin wrappers over the
 * core Intl helpers that resolve the active locale and calendar from the
 * settings store, so call sites never thread a locale prop through the tree.
 * Digits stay Latin in UI chrome (spec 13.11) via the core helpers.
 */

import { formatDate, formatMinutes, formatNumber, formatTime } from '@learning-hub/core'
import { readStoredSetting, useStoredSetting } from '@/lib/settings-store'

/** Active interface locale from `language.locale` (always registry-valid). */
export function currentLocale(): string {
  return readStoredSetting<string>('language.locale')
}

/** Active numeral preference from `language.numerals` ('auto' | 'latn' | 'arab'). */
function currentNumerals(): string {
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
 * Money stored in minor units, rendered with the exponent the document froze.
 *
 * Every billing row keeps its amount in minor units next to the currency and the number of decimal
 * places that amount is stored in. Dividing by a hardcoded 100 is wrong for a currency whose
 * exponent is not 2: 1000 minor units is 10.00 in USD but 1,000 in JPY and 1.000 in BHD. The
 * exponent comes from the row, never from the currency code, so an issued document keeps reading
 * the same even if a currency's exponent is changed later.
 *
 * `exponent` is null or missing only on a row that predates the column or a payload that does not
 * carry it yet; those fall back to 2, which is what every screen did before.
 */
export function formatAppMoney(
  minor: number,
  currency: string,
  exponent?: number | null,
): string {
  const places = typeof exponent === 'number' && Number.isInteger(exponent) && exponent >= 0 ? exponent : 2
  const major = minor / 10 ** places
  try {
    return formatAppNumber(major, {
      style: 'currency',
      currency,
      minimumFractionDigits: places,
      maximumFractionDigits: places,
    })
  } catch {
    return `${major.toFixed(places)} ${currency}`
  }
}

export function formatAppMinutes(totalMinutes: number): string {
  return formatMinutes(totalMinutes, currentLocale(), currentNumerals())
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
    minutes: (totalMinutes: number) => formatMinutes(totalMinutes, locale, numerals),
    date: (date: Date, options?: Intl.DateTimeFormatOptions) =>
      formatDate(date, locale, { calendar: cal, ...options }, numerals),
    time: (date: Date, options?: Intl.DateTimeFormatOptions) =>
      formatTime(date, locale, { calendar: cal, ...options }, numerals),
  }
}
