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
import {
  CATALOGS,
  ensureCatalog,
  ensureAllLanes,
  ensureLanes,
  isCatalogLoaded,
  isLaneLoaded,
  layerCatalogs,
  registerCatalog,
  registerLaneCatalogs,
  registerWholeEnglish,
} from './catalogs/registry'
import { formatNumber, resolveNumberingSystem, type NumeralPreference } from './format-options'
import { formatMessage, hasMessageBlock } from './plural'
import { localeChain } from './fallback'
import {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_CODES,
  deviceLocale,
  findLocale,
  localeDirection,
  type LocaleCode,
  type LocaleEntry,
} from './locales'
import { isolate, isolateNumberRuns } from './isolate'
import { PARAM_KINDS, type MessageParamsByKey, type ParamKind } from './param-kinds'

export * from './format-options'
export * from './format-dates'
export * from './plural'
export * from './fallback'
export * from './collation'
export * from './isolate'
export * from './transliterate'
export * from './pseudo'
export * from './dates'
export * from './language-names'

/** Locales with shipped catalogs. The list lives in `./locales` (the manifest). */
export const SUPPORTED_LOCALES = LOCALE_CODES
export type SupportedLocale = LocaleCode

export { DEFAULT_LOCALE, LOCALES, deviceLocale, findLocale, localeDirection }
export type { LocaleCode, LocaleEntry }

/**
 * Bundled catalogs, live: English ships with the app, and every other locale is a chunk that
 * `ensureCatalog` loads on demand and `registerCatalog` fills in place (catalogs/registry.ts).
 * Server code and tests register all of them up front where they start: apps/web/src/lib/api.ts,
 * the two tests/setup/i18n-catalogs.ts files, the render-preview support and lock entries, and
 * scripts/check-i18n-parity.mjs. A surface's own English lanes are statically imported and
 * merged by the surface itself (`registerLaneCatalogs`, its `*-lane-catalogs.ts` named by its lane
 * manifest), so the lanes it paints are in its module graph on both sides of the render; a caller
 * without a manifest loads lanes on demand through `ensureLanes`.
 */
export {
  CATALOGS,
  ensureAllLanes,
  ensureCatalog,
  ensureLanes,
  isCatalogLoaded,
  isLaneLoaded,
  layerCatalogs,
  registerCatalog,
  registerLaneCatalogs,
  registerWholeEnglish,
}

/** True when the locale's catalog exists. */
export function isSupportedLocale(locale: string): locale is SupportedLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(locale)
}

/**
 * Text direction for a locale (LAN-002), read from the locale manifest so direction can never
 * drift from the active language. A language the app does not ship reads left to right.
 */
export function directionFor(locale: string): 'ltr' | 'rtl' {
  return localeDirection(locale)
}

/** Base language subtag: "ar-EG" → "ar". */
export function baseLanguage(locale: string): string {
  return locale.split('-')[0]!.toLowerCase()
}

/** Interpolation params for {@link Translator.t}. */
export type MessageParams = Record<string, string | number>

/**
 * The arguments a key declares, when {@link PARAM_KINDS} names it, and {@link MessageParams} when it
 * does not.
 *
 * Intersected with `MessageParams` on purpose: a mapped key still takes the arguments the map does
 * not name (a sentence often names something beside its count), and the map decides the type only of
 * the arguments it does name. A key the map does not name is `MessageParams` unchanged, so a call
 * site outside the seed compiles and behaves exactly as it did.
 */
export type ParamsForKey<K extends string> = K extends keyof MessageParamsByKey
  ? MessageParamsByKey[K] & MessageParams
  : MessageParams

export interface Translator {
  locale: SupportedLocale
  dir: 'ltr' | 'rtl'
  /**
   * Resolves a key with params; falls back to English, then to the key.
   *
   * The params are typed from {@link ParamsForKey}, so a key in {@link PARAM_KINDS} takes the
   * arguments that key declares: a number argument is a number, and `String(n)` is a type error
   * rather than a silent opt-out of the reader's numeral preference.
   *
   * `isolate: false` turns off the bidi isolation of interpolated values, for a
   * call site whose result is not text on screen - a URL, a path, an attribute
   * that code reads back, a clipboard string. The isolates are invisible, so
   * one inside an href is a link that looks byte-identical and 404s.
   */
  t<K extends string>(key: K, params?: ParamsForKey<K>, options?: { isolate?: boolean }): string
  /** True when the key exists in the active locale or English. */
  has(key: string): boolean
}

/**
 * What a surface can tell the translator about its words. Only a printed sheet sets it today: the
 * digits a sheet's numbers are written in belong to the app's number formatter, so the sheet passes
 * the reader's numeral preference and the formatter resolves it (DSG-2803 rule 4). The convention
 * itself is undecided; this follows it rather than choosing one. Left out, every number is written
 * the way it always was, so no screen changes its digits by accident (spec 13.11).
 */
export interface TranslatorOptions {
  numerals?: NumeralPreference | string | null
  /**
   * False writes numbers without a grouping separator, as String() always did. A message argument
   * is often not a quantity (a year, an id), so the app translator keeps the digits the user chose
   * and leaves grouping to the formatter calls that mean a quantity. Default: group.
   */
  grouping?: boolean
}

/**
 * Creates a translator for a locale. Unknown locales fall back to English
 * entirely (with the key visible on misses).
 */
export function createTranslator(
  locale: string,
  catalogs: Record<string, Record<string, string>> = CATALOGS,
  options: TranslatorOptions = {},
): Translator {
  const chain = localeChain(locale)
  const resolved: SupportedLocale = chain.find(isSupportedLocale) ?? DEFAULT_LOCALE
  const lookupWithTag = (key: string): { text: string; tag: string } | undefined => {
    for (const tag of chain) {
      const hit = catalogs[tag]?.[key]
      if (hit !== undefined) return { text: hit, tag }
    }
    return undefined
  }
  const lookup = (key: string): string | undefined => lookupWithTag(key)?.text
  /**
   * True when a value came from a locale that runs the other way: an Arabic reader looking at a
   * sentence that only exists in English.
   *
   * That state is reachable by design - the Arabic catalog is a chunk loaded on demand
   * (`LocaleBootstrap`), so a screen paints before it arrives and falls back to English until it
   * does. An English sentence left unisolated inside an RTL paragraph is reordered by the bidi
   * algorithm around its numbers ("12 Lesson 3 of" for "Lesson 3 of 12"), which reads as broken
   * data rather than as a sentence in another language. Wrapping the value in FSI/PDI makes it one
   * left-to-right run, so the words and the digits keep their order inside the Arabic page.
   */
  const fallbackRunsTheOtherWay = (tag: string | undefined): boolean =>
    tag !== undefined &&
    directionFor(resolved) === 'rtl' &&
    directionFor(tag as SupportedLocale) !== 'rtl'
  const numerals = options.numerals
  const numberOptions = options.grouping === false ? { useGrouping: false } : undefined
  // A number goes through the app's own number formatter, so the digits and the grouping are
  // whatever the formatter resolves for this locale and preference and are never decided here. A
  // string is never touched, so a name that happens to hold a digit stays exactly as written. A
  // reader with no numerals preference still gets the grouping the options ask for: leaving the
  // preference out decides the digits, not whether a quantity is written as a quantity.
  const write = (value: string | number, kind?: ParamKind): string => {
    if (typeof value !== 'number' || (numerals === undefined && options.grouping !== true)) {
      return String(value)
    }
    // An identifier is written in the reader's digits and never grouped: a year of 2026 reads ٢٠٢٦
    // under Arabic-Indic and 2026 under Western, never ٢٬٠٢٦ and never 2,026. A quantity keeps the
    // grouping the options ask for, which is what a count of 1024 tasks should look like.
    const grouping = kind === 'identifier' ? { useGrouping: false } : numberOptions
    return formatNumber(value, resolved, grouping, numerals)
  }
  const translator = {
    locale: resolved,
    dir: directionFor(resolved),
    t(key: string, params?: MessageParams, options?: { isolate?: boolean }): string {
      const found = lookupWithTag(key)
      const template = found?.text ?? key
      // A value that came from a locale running the other way is one run, isolated at the edge, so
      // the paragraph's direction cannot reorder it. A value in the reader's own language is left
      // exactly as the catalog wrote it: it already belongs to the paragraph.
      const keepOrder = fallbackRunsTheOtherWay(found?.tag) ? isolate : (value: string) => value
      // The kinds this key declares, so a number argument is written as the kind of number it is
      // rather than as whatever the call site passed. An unmapped key has none and is written as before.
      const declared = (PARAM_KINDS as Record<string, Record<string, ParamKind>>)[key]
      const kindOf = (name: string): ParamKind | undefined => declared?.[name]
      if (!params) return keepOrder(template)
      // Bidi isolation of the values is on by default in an RTL locale: in Arabic a Latin name,
      // a `50%` or a `3` is a run of the opposite direction and the bidi algorithm may move it
      // across the surrounding words. A call site whose result is not text on screen (a URL, a
      // path, an attribute code reads back) passes isolate: false.
      const isolateValues = options?.isolate ?? directionFor(resolved) === 'rtl'
      if (hasMessageBlock(template))
        return keepOrder(
          formatMessage(
            template,
            params,
            resolved,
            numerals,
            key,
            write,
            isolateValues,
            numberOptions,
          ),
        )
      // A number with its sign, percent sign or ratio is one isolated run, so the mark stays on it.
      const folded = isolateValues
        ? isolateNumberRuns(template, (name) =>
            params[name] === undefined ? undefined : write(params[name], kindOf(name)),
          )
        : template
      return keepOrder(
        folded.replace(/\{(\w+)\}/g, (m, name: string) => {
          if (params[name] === undefined) return m
          const written = write(params[name], kindOf(name))
          return isolateValues ? isolate(written) : written
        }),
      )
    },
    has: (key) => lookup(key) !== undefined,
  }
  // The call signature is generic so a mapped key's arguments are typed (see ParamsForKey); this
  // implementation reads them as MessageParams, which is what every branch above does with them.
  return translator as Translator
}

/**
 * Formats a fraction as a percentage with a fixed rounding rule (TZN-005 rule 2).
 *
 * The default is a whole number, because a progress figure of 62.4 percent invites a precision the
 * reader does not need and cannot act on. A caller that genuinely has a fraction to show asks for its
 * digits explicitly, so rounding is a decision at the call site rather than a surprise from the default.
 */
export function formatPercent(
  fraction: number,
  locale: string,
  options?: { fractionDigits?: number },
  numerals?: NumeralPreference | string | null,
): string {
  const digits = Math.max(0, Math.round(options?.fractionDigits ?? 0))
  const formatted = formatNumber(
    Number.isFinite(fraction) ? fraction : 0,
    locale,
    {
      style: 'percent',
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    },
    numerals,
  )
  // A percentage is one unit: the digits and the sign belong together, and a caller that drops this
  // string into a sentence of its own should not have to keep them together itself. The unit is
  // isolated here, once (LAN-003, `./isolate`), so no call site can leave the sign outside it.
  // Arabic-Indic digits carry their own mark (U+061C) and already stay together, so only Latin
  // digits in a right-to-left locale need the isolate.
  return directionFor(locale) === 'rtl' && resolveNumberingSystem(locale, numerals) === 'latn'
    ? isolate(formatted)
    : formatted
}
