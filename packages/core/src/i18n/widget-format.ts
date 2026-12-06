/**
 * Widget value formatting for the reader's locale (DSG-305).
 *
 * AS-BUILT: `./format-options.ts` owns the numeral preference (`auto`/`latn`/`arab`) and
 * `./plural.ts` owns plural categories and ICU-style messages; `./isolate.ts` owns bidi isolation.
 * This module is the widget-facing layer those did not have: counts with plural forms, driven by
 * the digit preference. The percentage, score, duration, date, time and plain-number formatters it
 * used to carry had no call site outside its own test and were removed (#3729).
 *
 * Pure and dependency-free: `Intl` only, no catalog lookups here.
 */
import { pluralCategory } from './plural'

export type DigitPreference = 'arabic' | 'latin' | 'locale'
export type CalendarPreference = 'gregory' | 'islamic' | 'islamic-umalqura'

export interface WidgetFormatOptions {
  locale: string
  digits?: DigitPreference
  calendar?: CalendarPreference
  hour12?: boolean
}

/** Locale whose digits a preference asks for. */
export function numberingSystemFor(
  locale: string,
  digits: DigitPreference = 'locale',
): 'latn' | 'arab' {
  if (digits === 'arabic') return 'arab'
  if (digits === 'latin') return 'latn'
  return locale.toLowerCase().startsWith('ar') ? 'arab' : 'latn'
}

function formatter(
  options: WidgetFormatOptions,
  extra: Intl.NumberFormatOptions = {},
): Intl.NumberFormat {
  return new Intl.NumberFormat(options.locale, {
    numberingSystem: numberingSystemFor(options.locale, options.digits),
    ...extra,
  })
}

/** A count with its plural form and its unit: "12 cards due", not "12" (DSG-301 rule 7, DSG-305 rule 7). */
export function formatWidgetCount(
  count: number,
  unit: { one: string; other: string; two?: string; few?: string; many?: string; zero?: string },
  options: WidgetFormatOptions,
): string {
  const category = pluralCategory(options.locale, count)
  const label = (unit as Record<string, string | undefined>)[category] ?? unit.other
  return `${formatter(options).format(count)} ${label}`
}

