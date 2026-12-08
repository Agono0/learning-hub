/**
 * Learning HUB: numeral preference (LAN-006).
 *
 * `latn` renders Western digits, `arab` Arabic-Indic, and `auto` - the registry
 * default, so the state of a reader who never opened the setting - gives an
 * Arabic base language Arabic-Indic and everything else its own locale's system:
 * `ar` and `ar-EG` give Arabic-Indic, `en` gives Western. CLDR alone would leave
 * bare `ar` on Western digits (`ar-EG` is the tag that carries Arabic-Indic), and
 * `auto` used to follow that literally, which meant the default state of the
 * product showed Latin digits on every Arabic screen. An explicit `latn` or
 * `arab` still wins over the locale in both directions.
 */

import { DEFAULT_LOCALE } from './locales'

export const NUMERAL_PREFERENCES = ['auto', 'latn', 'arab'] as const
export type NumeralPreference = (typeof NUMERAL_PREFERENCES)[number]

export type NumberingSystem = 'latn' | 'arab'

/** True when the value is one of the three registry options. */
export function isNumeralPreference(value: unknown): value is NumeralPreference {
  return typeof value === 'string' && (NUMERAL_PREFERENCES as readonly string[]).includes(value)
}

/** Resolves the preference to an Intl numbering system. Unknown values mean latn. */
export function resolveNumberingSystem(
  locale: string,
  preference?: NumeralPreference | string | null,
): NumberingSystem {
  if (preference === 'arab') return 'arab'
  if (preference === 'latn') return 'latn'
  // 'auto', a missing preference and a setting still loading all mean "digits that suit this reader".
  if (preference === undefined || preference === null || preference === 'auto') {
    const tag = tagFor(locale)
    // The app ships two locales, en and ar, and CLDR gives bare `ar` Western digits (`ar-EG` is the
    // tag that carries Arabic-Indic). Following the tag literally would leave `auto` Latin on the
    // only Arabic locale the product has, which is the state this preference exists to end, so an
    // Arabic base language means Arabic-Indic and everything else takes the locale's own system.
    return tag.toLowerCase().startsWith('ar') ? 'arab' : localeNumberingSystem(tag)
  }
  return 'latn'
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

/**
 * A byte count with its unit: `512 B`, `1.5 KB`, `3 MB`.
 *
 * This is TZN-005 rule 3 as the app actually ships it: stepping from GB down to B, one decimal from
 * KB up, Latin unit letters, and digits and decimal separator from the numeral preference. The rule
 * used to say a size is megabytes with one decimal, which never shipped - five call sites have
 * stepped units, and a file of a few kilobytes has never read as `0.0 MB` - so the rule is corrected
 * here rather than dropped, and the helper that implemented the old text is gone with it.
 *
 * A size is a quantity on screen, so its digits and decimal separator follow the numeral
 * preference: an Arabic-Indic reader gets `٣ MB`, not `3 MB`. The unit steps stay (GB, MB, KB, B)
 * in Latin letters because two files in one list must be comparable, and `MB` is an abbreviation
 * rather than a word to translate. A size is not an identifier like a version string or a file
 * name, which stay Latin in every locale.
 */
export function formatSize(
  bytes: number,
  locale: string,
  numerals?: NumeralPreference | string | null,
): string {
  const n = Number.isFinite(bytes) ? Math.max(0, bytes) : 0
  const steps: [string, number][] = [
    ['GB', 1024 * 1024 * 1024],
    ['MB', 1024 * 1024],
    ['KB', 1024],
  ]
  for (const [unit, size] of steps) {
    if (n >= size) {
      return `${formatNumber(n / size, locale, { maximumFractionDigits: 1 }, numerals)} ${unit}`
    }
  }
  return `${formatNumber(n, locale, { maximumFractionDigits: 0 }, numerals)} B`
}
