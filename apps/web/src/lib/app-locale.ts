/**
 * @file app-locale.ts
 * @description The locale the app is actually showing, and the one way a component formats a moment
 * with it (spec 16.30 TZN-001.1).
 *
 * `document.documentElement.lang` is set before first paint by the boot script in `locale-init`, so
 * it is the single honest answer to "which language is this screen in". Components that take a
 * `locale` prop keep using it; this module exists for the ones that never had one and therefore fell
 * back to `toLocaleString()` with no argument, which formats in the device's language rather than
 * the app's and can disagree with every other date on the screen.
 *
 * Formatting itself is not reimplemented here: `formatDate` and `formatTime` in
 * `@learning-hub/core/i18n/index` own the shapes, and this module only decides which of them a
 * moment gets and what to do when the value cannot be read.
 */

import { formatDate, formatTime, isSupportedLocale } from '@learning-hub/core/i18n/index'
import type { LocaleCode } from '@learning-hub/core/i18n/locales'

export type AppLocale = LocaleCode

/**
 * The locale for a `<html lang>` value. A shipped locale reads as itself (the locale manifest);
 * a missing or unknown value reads as English, which is the app's default.
 */
export function appLocaleFrom(lang: string | null | undefined): AppLocale {
  return lang && isSupportedLocale(lang) ? lang : 'en'
}

/**
 * The locale on the page right now. A server render reads as English because there is no document
 * yet, and the boot script corrects it before the first paint on the client.
 */
export function currentAppLocale(): AppLocale {
  if (typeof document === 'undefined') return 'en'
  return appLocaleFrom(document.documentElement.lang)
}

/** What a moment is being shown as: a whole date, a clock time, or both. */
export type MomentKind = 'date' | 'time' | 'date-time'

export interface MomentOptions {
  /** The zone the moment belongs to, when it is not the reader's own. */
  timeZone?: string
  /** Digits to use, when the screen has already decided them. */
  numerals?: string | null
  /**
   * The shape, when the screen already decided one - `{ weekday: 'short' }`, a
   * `dateStyle`/`timeStyle` preset, or a date and a clock in one line.
   *
   * With a shape the moment is formatted in a single Intl pass, so a field the
   * shape leaves out is out: `{ weekday: 'long', year: undefined }` prints the
   * weekday alone. Without one, the defaults below apply.
   */
  format?: Intl.DateTimeFormatOptions
}

/**
 * A moment in the app's language, or null when the value is not a moment at all.
 *
 * Null is the point: `new Date('nonsense').toLocaleString()` prints "Invalid Date" into the page,
 * and a caller that gets null can show nothing instead of a word no reader should see.
 */
export function formatMoment(
  value: string | number | Date | null | undefined,
  locale: AppLocale | string,
  kind: MomentKind = 'date-time',
  options: MomentOptions = {},
): string | null {
  if (value === null || value === undefined || value === '') return null
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return null
  const zone = options.timeZone ? { timeZone: options.timeZone } : undefined
  if (options.format) {
    // One Intl pass with the shape the screen decided. A clock-only shape goes through
    // formatTime: formatDate fills in year, month and day, which would put a date in
    // front of a time.
    const shape = { ...zone, ...options.format }
    return kind === 'time'
      ? formatTime(date, locale, shape, options.numerals)
      : formatDate(date, locale, shape, options.numerals)
  }
  if (kind === 'date') return formatDate(date, locale, zone, options.numerals)
  if (kind === 'time') return formatTime(date, locale, zone, options.numerals)
  return `${formatDate(date, locale, zone, options.numerals)}, ${formatTime(date, locale, zone, options.numerals)}`
}
