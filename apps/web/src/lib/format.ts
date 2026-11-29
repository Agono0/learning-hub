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

/** Active calendar from `language.calendar` ('gregorian' | 'hijri'). */
function currentCalendar(): string {
  return readStoredSetting<string>('language.calendar')
}

export function formatAppNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return formatNumber(value, currentLocale(), options)
}

export function formatAppMinutes(totalMinutes: number): string {
  return formatMinutes(totalMinutes, currentLocale())
}

export function formatAppDate(date: Date, options?: Intl.DateTimeFormatOptions): string {
  return formatAppDateTime(date, options)
}

export function formatAppTime(date: Date, options?: Intl.DateTimeFormatOptions): string {
  return formatTime(date, currentLocale(), {
    calendar: currentCalendar() === 'hijri' ? 'islamic-umalqura' : 'gregory',
    ...options,
  })
}

/** Dates carry the user's calendar choice (LAN-004): Hijri when selected. */
export function formatAppDateTime(date: Date, options?: Intl.DateTimeFormatOptions): string {
  return formatDate(date, currentLocale(), {
    calendar: currentCalendar() === 'hijri' ? 'islamic-umalqura' : 'gregory',
    ...options,
  })
}

/**
 * Reactive variant for components: re-renders when `language.locale` or
 * `language.calendar` changes (both apply 'live' per the registry).
 */
export function useAppFormatters() {
  const locale = useStoredSetting<string>('language.locale')
  const calendar = useStoredSetting<string>('language.calendar')
  const cal = calendar === 'hijri' ? 'islamic-umalqura' : 'gregory'
  return {
    locale,
    calendar,
    number: (value: number, options?: Intl.NumberFormatOptions) =>
      formatNumber(value, locale, options),
    minutes: (totalMinutes: number) => formatMinutes(totalMinutes, locale),
    date: (date: Date, options?: Intl.DateTimeFormatOptions) =>
      formatDate(date, locale, { calendar: cal, ...options }),
    time: (date: Date, options?: Intl.DateTimeFormatOptions) =>
      formatTime(date, locale, { calendar: cal, ...options }),
  }
}
