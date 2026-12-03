/**
 * Widget value formatting for the reader's locale (DSG-305).
 *
 * AS-BUILT: `./format-options.ts` owns the numeral preference (`auto`/`latn`/`arab`) and
 * `./plural.ts` owns plural categories and ICU-style messages; `./isolate.ts` owns bidi isolation.
 * This module is the widget-facing layer those did not have: counts with plural forms, percentages
 * capped at two decimals, durations that switch from words to `mm:ss` at sixty seconds, dates and
 * times, all driven by the digit, calendar and hour-cycle preferences.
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

/** A percentage with the locale separator and at most two decimals (rule 2). */
export function formatWidgetPercent(value: number, options: WidgetFormatOptions): string {
  return formatter(options, { style: 'percent', maximumFractionDigits: 2 }).format(value)
}

/** A ratio or score, capped at two decimals (rule 2). */
export function formatWidgetScore(value: number, options: WidgetFormatOptions): string {
  return formatter(options, { maximumFractionDigits: 2 }).format(value)
}

const DURATION_WORDS: Record<
  string,
  { one: string; two: string; few: string; many: string; other: string; zero: string }
> = {
  en: {
    zero: '0 minutes',
    one: '1 minute',
    two: '2 minutes',
    few: '{n} minutes',
    many: '{n} minutes',
    other: '{n} minutes',
  },
  ar: {
    zero: '0 دقيقة',
    one: 'دقيقة واحدة',
    two: 'دقيقتان',
    few: '{n} دقائق',
    many: '{n} دقيقة',
    other: '{n} دقيقة',
  },
}

function durationCatalog(locale: string) {
  return DURATION_WORDS[locale.split('-')[0]] ?? DURATION_WORDS.en
}

/**
 * Durations: localized words at sixty seconds and above, `mm:ss` below, with the separator kept
 * LTR so an RTL surface does not reorder it (rule 3).
 */
export function formatWidgetDuration(seconds: number, options: WidgetFormatOptions): string {
  const total = Math.max(0, Math.round(seconds))
  if (total >= 60) {
    const minutes = Math.round(total / 60)
    const catalog = durationCatalog(options.locale)
    const category = pluralCategory(options.locale, minutes)
    const template = catalog[category as keyof typeof catalog] ?? catalog.other
    return template.replace('{n}', formatter(options).format(minutes))
  }
  const mm = String(Math.floor(total / 60)).padStart(2, '0')
  const ss = String(total % 60).padStart(2, '0')
  return `\u2066${mm}:${ss}\u2069`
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

/** A date in the reader's calendar; exam dates stay Gregorian by passing `calendar: 'gregory'` (rule 4). */
export function formatWidgetDate(
  date: Date,
  options: WidgetFormatOptions,
  style: 'short' | 'medium' | 'long' = 'medium',
): string {
  return new Intl.DateTimeFormat(options.locale, {
    calendar: options.calendar ?? 'gregory',
    numberingSystem: numberingSystemFor(options.locale, options.digits),
    dateStyle: style,
  }).format(date)
}

/** A time honouring the 12/24 hour preference with localized day-period words (rule 5). */
export function formatWidgetTime(date: Date, options: WidgetFormatOptions): string {
  return new Intl.DateTimeFormat(options.locale, {
    numberingSystem: numberingSystemFor(options.locale, options.digits),
    hour: 'numeric',
    minute: '2-digit',
    hour12: options.hour12 ?? true,
  }).format(date)
}

/** Digit-system choice applies to every numeric widget; this is the single place it is read (rule 1). */
export function formatWidgetNumber(value: number, options: WidgetFormatOptions): string {
  return formatter(options).format(value)
}
