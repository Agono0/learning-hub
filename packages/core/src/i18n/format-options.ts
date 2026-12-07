/**
 * Learning HUB: numeral preference (LAN-006).
 *
 * `auto` and `latn` both render Western digits, which is the behavior the app
 * shipped with (spec 13.11: digits in UI chrome stay Latin). `arab` renders
 * Arabic-Indic digits. Formatters that receive no preference keep their
 * existing output byte for byte.
 */

import { DEFAULT_LOCALE, findLocale } from './locales'

export const NUMERAL_PREFERENCES = ['auto', 'latn', 'arab'] as const
export type NumeralPreference = (typeof NUMERAL_PREFERENCES)[number]

export type NumberingSystem = 'latn' | 'arab'

/** True when the value is one of the three registry options. */
export function isNumeralPreference(value: unknown): value is NumeralPreference {
  return typeof value === 'string' && (NUMERAL_PREFERENCES as readonly string[]).includes(value)
}

/**
 * Resolves the preference to an Intl numbering system.
 *
 * An explicit choice wins both ways. `auto` - and a preference that has not resolved yet - means
 * Arabic-Indic digits on an Arabic screen and Latin digits everywhere else: this product ships one
 * Arabic locale, `ar`, and CLDR gives `ar` Latin digits, so a literal locale lookup would leave the
 * setting doing nothing on the only Arabic screen there is. A value the registry does not offer
 * stays Latin rather than guessing.
 */
export function resolveNumberingSystem(
  locale: string,
  preference?: NumeralPreference | string | null,
): NumberingSystem {
  if (preference === 'arab') return 'arab'
  if (preference === 'latn') return 'latn'
  if (preference !== undefined && preference !== null && preference !== 'auto') return 'latn'
  return findLocale(locale)?.code === 'ar' ? 'arab' : 'latn'
}

/**
 * The numbering system CLDR gives a locale on its own: `ar` resolves to latn, `ar-EG` to arab.
 * This reports what a locale would do untouched. It is not a way for a call site to choose its
 * digits. Digits come from the stored `language.numerals` preference, through formatAppNumber
 * (or the core formatters given that preference), and no call site passes a numbering system of
 * its own. Digits and separators always come from the same numbering system.
 */
export function localeNumberingSystem(locale: string): NumberingSystem {
  try {
    return new Intl.NumberFormat(locale).resolvedOptions().numberingSystem === 'arab'
      ? 'arab'
      : 'latn'
  } catch {
    return 'latn'
  }
}

/**
 * The tag to build on: the given one when it can form a BCP-47 tag, the app's default locale
 * otherwise. A stored setting that has not resolved yet arrives as `undefined`, `null` or an empty
 * string, and interpolating that gives `undefined-u-nu-latn`, which `Intl` rejects with a
 * RangeError that takes the whole surface down (#5121).
 *
 * `und` is not the substitute: ICU drops the numbering-system extension for an undetermined
 * language, so `und-u-nu-arab` resolves to latn and an Arabic-Indic reader would silently get
 * Western digits.
 */
function tagFor(locale: string): string {
  if (typeof locale !== 'string') return DEFAULT_LOCALE
  const tag = locale.trim()
  return /^[a-z]{2,8}(?:-[a-z0-9]{1,8})*$/i.test(tag) ? tag : DEFAULT_LOCALE
}

/** Appends the numbering-system extension used by every core formatter. */
export function withNumberingSystem(
  locale: string,
  preference?: NumeralPreference | string | null,
): string {
  const tag = tagFor(locale)
  return `${tag}-u-nu-${resolveNumberingSystem(tag, preference)}`
}

/** A missing or non-finite number renders as a dash, never as "NaN" (FMT-001 rule 4). */
export const INVALID_NUMBER_DASH = '\u2014'

/**
 * The app's one number formatter. Digits come from the numeral preference and
 * never from the locale's own CLDR choice, so the stored setting wins.
 */
export function formatNumber(
  value: number,
  locale: string,
  options?: Intl.NumberFormatOptions,
  numerals?: NumeralPreference | string | null,
): string {
  if (!Number.isFinite(value)) return INVALID_NUMBER_DASH
  return new Intl.NumberFormat(withNumberingSystem(locale, numerals), options).format(value)
}
