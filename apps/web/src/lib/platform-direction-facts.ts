/**
 * @file platform-direction-facts.ts
 * @description How a right-to-left locale is handled (spec 25, T4).
 *
 * Pure: the panel hands in a case, and this file answers with the rules `platform-rtl` already owns
 * - which digits each context gets, what mirrors, how a missing string is handled, whether a locale
 * change costs anything, how dates and numbers are stored, and what search normalization covers.
 * Nothing here reads the locale, and nothing is stored or sent.
 */
import {
  ARABIC_NORMALIZATION,
  RTL_AUDIT_REFERENCE_LOCALE,
  chromeMirrorsInRtl,
  digitsFor,
  localeChangeLosesNavigationState,
  localeChangeRequiresRestart,
  mediaContentMirrors,
  missingStringFallback,
  normalizationAltersStoredContent,
  parseLocaleNumber,
  partialTranslationReleaseBlocker,
  rawKeysShip,
  storedDateFormat,
  weekStartSource,
  type DigitContext,
} from '@learning-hub/core/platform-rtl'

/** One line of the answer, as catalog keys and parameters: no English is composed here. */
export interface DirectionFactPart {
  /** Stable id for the row, and the suffix of its label and value keys. */
  key: string
  /** Catalog key suffix under `platform.direction.` for the label. */
  labelKey: string
  /** Catalog key suffix under `platform.direction.` for the value. */
  valueKey: string
  /** Values the value sentence interpolates. */
  params: Record<string, string | number>
  /** The rule that decided the answer: an id, not copy, so it is never translated. */
  rule: string
}

/** The case the panel asks about. */
export interface DirectionCase {
  /** Which kind of text the digit question is about. */
  context: DigitContext
  /** The numerals the interface language uses, as a description such as `arabic-indic`. */
  localeNumerals: string
  /** A number typed the way the person's locale formats it. */
  numberInput: string
}

/** A starting case: a counter in an Arabic interface, and an Arabic-formatted number. */
export function defaultDirectionCase(): DirectionCase {
  return {
    context: 'ui-counter',
    localeNumerals: 'arabic-indic',
    numberInput: '\u0661\u0662\u0663\u066b\u0664\u0665',
  }
}

/**
 * The same decisions as the panel shows, as keys the catalog owns.
 *
 * `directionFacts` used to compose these sentences in English and the panel painted them, which is
 * why the page that explains a right-to-left interface was the one page guaranteed to stay
 * left-to-right and English. The sentences now live in the `l8d-platform` lane in both languages
 * and this file only decides which key and which values answer the case in front of it.
 */
export function directionFactParts(input: DirectionCase): DirectionFactPart[] {
  const parsed = parseLocaleNumber(input.numberInput)
  const digits = digitsFor(input.context, input.localeNumerals)

  return [
    {
      key: 'digits',
      labelKey: 'fact.digits.label',
      valueKey: `fact.digits.value.${contextKey(input.context)}`,
      params: { context: `platform.direction.context.${contextKey(input.context)}`, digits },
      rule: 'platform-rtl: digitsFor, PLAT-523',
    },
    {
      key: 'mirroring',
      labelKey: 'fact.mirroring.label',
      valueKey: 'fact.mirroring.value',
      params: {
        chrome: chromeMirrorsInRtl() ? 'word.mirrors' : 'word.staysPut',
        media: mediaContentMirrors() ? 'word.mirrorsToo' : 'word.keepsOwn',
        locale: RTL_AUDIT_REFERENCE_LOCALE,
      },
      rule: 'platform-rtl: chromeMirrorsInRtl, PLAT-522',
    },
    {
      key: 'missing-string',
      labelKey: 'fact.missing.label',
      valueKey: 'fact.missing.value',
      params: {
        fallback: missingStringFallback(),
        rawKey: rawKeysShip() ? 'word.canShip' : 'word.neverShips',
        partial: partialTranslationReleaseBlocker() ? 'word.blocks' : 'word.doesNotBlock',
      },
      rule: 'platform-rtl: missingStringFallback, PLAT-524',
    },
    {
      key: 'locale-change',
      labelKey: 'fact.localeChange.label',
      valueKey: 'fact.localeChange.value',
      params: {
        restart: localeChangeRequiresRestart() ? 'word.required' : 'word.notRequired',
        navState: localeChangeLosesNavigationState() ? 'word.lost' : 'word.kept',
      },
      rule: 'platform-rtl: localeChangeRequiresRestart, PLAT-525',
    },
    {
      key: 'dates',
      labelKey: 'fact.dates.label',
      valueKey: 'fact.dates.value',
      params: { format: storedDateFormat(), weekStart: weekStartSource() },
      rule: 'platform-rtl: storedDateFormat, PLAT-527',
    },
    {
      key: 'normalization',
      labelKey: 'fact.normalization.label',
      valueKey: 'fact.normalization.value',
      params: {
        list: ARABIC_NORMALIZATION.join(', '),
        alters: normalizationAltersStoredContent() ? 'word.alters' : 'word.neverAlters',
      },
      rule: 'platform-rtl: ARABIC_NORMALIZATION, PLAT-528',
    },
    {
      key: 'number-parse',
      labelKey: 'fact.numberParse.label',
      valueKey: parsed === null ? 'fact.numberParse.value.nan' : 'fact.numberParse.value.parsed',
      params: { value: input.numberInput, parsed: parsed ?? 0 },
      rule: 'platform-rtl: parseLocaleNumber, PLAT-529 rule 4',
    },
  ]
}

/** The select's option id, as the catalog key suffix that names it. */
export function contextKey(context: DigitContext): string {
  return context === 'user-content' ? 'userContent' : context === 'ui-counter' ? 'uiCounter' : 'codeOrId'
}
