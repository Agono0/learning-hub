/**
 * Learning HUB: numeral preference (LAN-006).
 *
 * `auto` and `latn` both render Western digits, which is the behavior the app
 * shipped with (spec 13.11: digits in UI chrome stay Latin). `arab` renders
 * Arabic-Indic digits. Formatters that receive no preference keep their
 * existing output byte for byte.
 */

export const NUMERAL_PREFERENCES = ['auto', 'latn', 'arab'] as const
export type NumeralPreference = (typeof NUMERAL_PREFERENCES)[number]

export type NumberingSystem = 'latn' | 'arab'

/** True when the value is one of the three registry options. */
export function isNumeralPreference(value: unknown): value is NumeralPreference {
  return typeof value === 'string' && (NUMERAL_PREFERENCES as readonly string[]).includes(value)
}

/** Resolves the preference to an Intl numbering system. Unknown values mean latn. */
export function resolveNumberingSystem(
  _locale: string,
  preference?: NumeralPreference | string | null,
): NumberingSystem {
  return preference === 'arab' ? 'arab' : 'latn'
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

/** Appends the numbering-system extension used by every core formatter. */
export function withNumberingSystem(
  locale: string,
  preference?: NumeralPreference | string | null,
): string {
  // A stored setting that has not resolved yet hands the formatters `undefined`, and interpolating
  // it built "undefined-u-nu-latn" - a tag Intl rejects with RangeError: Invalid language tag, so
  // the first paint of a billing or date surface threw instead of drawing. The fallback is the
  // repo's own default locale (locale-negotiation.ts:45), because `und` is not a substitute here:
  // Intl drops the numbering-system extension for an undetermined language, so `und-u-nu-arab`
  // resolves back to latn and the reader would silently lose their digits.
  const base = typeof locale === 'string' && locale.trim() !== '' ? locale : 'en'
  return `${base}-u-nu-${resolveNumberingSystem(locale, preference)}`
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
