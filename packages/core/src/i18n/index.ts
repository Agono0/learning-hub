/**
 * Learning HUB — Message catalog core and locale formatting (I18N-001 core,
 * LAN-002 direction, LAN formatting rules).
 *
 * The catalog is a flat map of message keys to strings per locale. Every
 * user-facing label the new ambient/settings code adds is a catalog key,
 * never a literal (SET-003 RTL rule: "Registry labels are keys into the
 * message catalog, not literals"). The translator resolves a key with a
 * fallback chain: requested locale → base language → English → the key
 * itself (so a missing translation is visible in development, never blank).
 *
 * Direction is derived from the locale, not stored, so a language switch
 * flips layout without a second setting (LAN-002).
 */
import { ar } from './catalogs/ar'
import { en } from './catalogs/en'
import { withNumberingSystem, type NumeralPreference } from './format-options'
import { formatMessage, hasPlural } from './plural'
import { localeChain } from './fallback'
import { isolate } from './isolate'

export * from './format-options'
export * from './plural'
export * from './compact'
export * from './fallback'
export * from './collation'
export * from './isolate'
export * from './pseudo'

/** Locales with shipped catalogs. */
export const SUPPORTED_LOCALES = ['en', 'ar'] as const
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number]

export const DEFAULT_LOCALE: SupportedLocale = 'en'

/** Bundled catalogs. */
export const CATALOGS: Record<SupportedLocale, Record<string, string>> = { en, ar }

/** True when the locale's catalog exists. */
export function isSupportedLocale(locale: string): locale is SupportedLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(locale)
}

/**
 * Text direction for a locale (LAN-002). Arabic is RTL; everything else we
 * ship today is LTR. Derived from the locale so direction can never drift
 * from the active language.
 */
export function directionFor(locale: string): 'ltr' | 'rtl' {
  return baseLanguage(locale) === 'ar' ? 'rtl' : 'ltr'
}

/** Base language subtag: "ar-EG" → "ar". */
export function baseLanguage(locale: string): string {
  return locale.split('-')[0]!.toLowerCase()
}

/** Interpolation params for {@link Translator.t}. */
export type MessageParams = Record<string, string | number>

export interface Translator {
  locale: SupportedLocale
  dir: 'ltr' | 'rtl'
  /**
   * Resolves a key with params; falls back to English, then to the key.
   *
   * `isolate: false` turns off the bidi isolation of interpolated values, for a
   * call site whose result is not text on screen - a URL, a path, an attribute
   * that code reads back, a clipboard string. The isolates are invisible, so
   * one inside an href is a link that looks byte-identical and 404s.
   */
  t(key: string, params?: MessageParams, options?: { isolate?: boolean }): string
  /** True when the key exists in the active locale or English. */
  has(key: string): boolean
}

/**
 * A value placed inside a translated sentence (LAN-003 rule 2).
 *
 * The template's own direction decides the sentence; the value keeps its own.
 * In Arabic a Latin name, a `50%`, a `3` or a path is a run of the opposite
 * direction, and the bidi algorithm is free to move it across the surrounding
 * words and punctuation - `50%` reads as `%50`, `{name} (3)` puts the bracket
 * on the wrong side. Isolating the value pins it to its place in the sentence.
 * Only RTL locales need it: in English the isolate is invisible, but it would
 * still change every string a test compares, so it is not applied there.
 */
function interpolated(value: string, locale: SupportedLocale): string {
  return locale === 'ar' ? isolate(value) : value
}

/**
 * Creates a translator for a locale. Unknown locales fall back to English
 * entirely (with the key visible on misses).
 */
export function createTranslator(
  locale: string,
  catalogs: Record<string, Record<string, string>> = CATALOGS,
): Translator {
  const chain = localeChain(locale)
  const resolved: SupportedLocale = chain.find(isSupportedLocale) ?? DEFAULT_LOCALE
  const lookup = (key: string): string | undefined => {
    for (const tag of chain) {
      const hit = catalogs[tag]?.[key]
      if (hit !== undefined) return hit
    }
    return undefined
  }
  return {
    locale: resolved,
    dir: directionFor(resolved),
    t(key, params, options) {
      const template = lookup(key) ?? key
      if (!params) return template
      const isolateValues = options?.isolate ?? resolved === 'ar'
      if (hasPlural(template))
        return formatMessage(template, params, resolved, { isolate: isolateValues })
      return template.replace(/\{(\w+)\}/g, (m, name: string) =>
        params[name] === undefined
          ? m
          : isolateValues
            ? interpolated(String(params[name]), resolved)
            : String(params[name]),
      )
    },
    has: (key) => lookup(key) !== undefined,
  }
}

/** Stands in for a value Intl would print as "NaN" or "∞" (FMT-001 rule 4). */
export const INVALID_NUMBER_DASH = '\u2014'

/**
 * Formats a number in the locale using Latin digits. Spec 13.11: digits in
 * UI chrome stay Latin for consistency with timers and stats; Arabic content
 * text keeps its own digits. `numberingSystem: 'latn'` makes that explicit
 * and deterministic across platforms.
 *
 * NaN and Infinity never reach the user as "NaN" or "∞": they render as a
 * plain dash, which the calling surface can pair with a tooltip (FMT-001
 * rule 4). Every caller inherits this, so a missing value cannot leak an
 * English token into an Arabic screen.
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
 * Formats a duration in minutes as "h:mm" using locale digits rules. A
 * non-finite duration returns the dash alone rather than "—:0—", so a missing
 * value reads as one placeholder (FMT-001 rule 4).
 */
export function formatMinutes(
  totalMinutes: number,
  locale: string,
  numerals?: NumeralPreference | string | null,
): string {
  if (!Number.isFinite(totalMinutes)) return INVALID_NUMBER_DASH
  const minutes = Math.max(0, Math.round(totalMinutes))
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  const mm = formatNumber(m, locale, undefined, numerals).padStart(2, '0')
  return `${formatNumber(h, locale, undefined, numerals)}:${mm}`
}

/**
 * Formats a date for headers, Gregorian, locale month names.
 *
 * `dateStyle` is a whole-date preset and Intl refuses it next to year/month/day, so a caller
 * that passes a style replaces the defaults instead of being merged with them. Call sites use
 * `dateStyle` for short dates; without this the constructor throws and takes the screen down.
 */
export function formatDate(
  date: Date,
  locale: string,
  options?: Intl.DateTimeFormatOptions,
  numerals?: NumeralPreference | string | null,
): string {
  const base: Intl.DateTimeFormatOptions = options?.dateStyle
    ? {}
    : { year: 'numeric', month: 'long', day: 'numeric' }
  return new Intl.DateTimeFormat(withNumberingSystem(locale, numerals), {
    ...base,
    ...options,
  }).format(date)
}

/** Formats a wall-clock time (HH:MM by default); a `timeStyle` preset replaces the defaults. */
export function formatTime(
  date: Date,
  locale: string,
  options?: Intl.DateTimeFormatOptions,
  numerals?: NumeralPreference | string | null,
): string {
  const base: Intl.DateTimeFormatOptions = options?.timeStyle
    ? {}
    : { hour: '2-digit', minute: '2-digit' }
  return new Intl.DateTimeFormat(withNumberingSystem(locale, numerals), {
    ...base,
    ...options,
  }).format(date)
}
