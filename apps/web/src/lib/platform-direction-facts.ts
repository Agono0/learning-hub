/**
 * @file platform-direction-facts.ts
 * @description How a right-to-left locale is handled (spec 25, T4).
 *
 * Pure: the panel hands in a case, and this file answers with the rules `platform-rtl` already owns
 * - which digits each context gets, what mirrors, how a missing string is handled, whether a locale
 * change costs anything, how dates and numbers are stored, and what search normalization covers.
 * Nothing here reads the locale, and nothing is stored or sent.
 *
 * Since #2743 this file carries no copy at all: it answers with the values to interpolate and the
 * flags that choose which sentence applies, and the panel turns them into words through one literal
 * catalog call per sentence. That keeps every key visible to `gen-surface-catalogs`, which cannot
 * see a key held in a variable.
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

/** The seven questions this panel answers, in the order it answers them. */
export type DirectionFactKey =
  | 'digits'
  | 'mirroring'
  | 'missing-string'
  | 'locale-change'
  | 'dates'
  | 'normalization'
  | 'number-parse'

/** One line of the answer: the values it interpolates, which sentence applies, and the rule. */
export interface DirectionFact {
  key: DirectionFactKey
  /** Values interpolated as they are: numbers, digits, locale names, a typed string. */
  data: Record<string, string | number>
  /** Which sentence applies. Flags and a context, never copy. */
  flags: {
    /** The kind of text the digit question is about. */
    context?: DigitContext
    /** Chrome mirrors in a right-to-left locale. */
    chrome?: boolean
    /** Media content mirrors too. */
    media?: boolean
    /** A raw key can ship. */
    rawKey?: boolean
    /** A partial translation blocks a release. */
    partial?: boolean
    /** A locale change needs a restart. */
    restart?: boolean
    /** A locale change loses navigation state. */
    navigation?: boolean
    /** Normalization alters stored content. */
    stored?: boolean
    /** The typed text parsed to a number. */
    parsed?: boolean
  }
  /** The rule that decided the answer. A rule id, not copy, and the same in both languages. */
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

/** The decisions that depend on the case in front of us. */
export function directionFacts(input: DirectionCase): DirectionFact[] {
  const parsed = parseLocaleNumber(input.numberInput)

  return [
    {
      key: 'digits',
      data: { digits: digitsFor(input.context, input.localeNumerals) },
      flags: { context: input.context },
      rule: 'platform-rtl: digitsFor, PLAT-523',
    },
    {
      key: 'mirroring',
      data: { locale: RTL_AUDIT_REFERENCE_LOCALE },
      flags: { chrome: chromeMirrorsInRtl(), media: mediaContentMirrors() },
      rule: 'platform-rtl: chromeMirrorsInRtl, PLAT-522',
    },
    {
      key: 'missing-string',
      data: { fallback: missingStringFallback() },
      flags: {
        rawKey: rawKeysShip(),
        partial: partialTranslationReleaseBlocker(),
      },
      rule: 'platform-rtl: missingStringFallback, PLAT-524',
    },
    {
      key: 'locale-change',
      data: {},
      flags: {
        restart: localeChangeRequiresRestart(),
        navigation: localeChangeLosesNavigationState(),
      },
      rule: 'platform-rtl: localeChangeRequiresRestart, PLAT-525',
    },
    {
      key: 'dates',
      data: { format: storedDateFormat(), weekStart: weekStartSource() },
      flags: {},
      rule: 'platform-rtl: storedDateFormat, PLAT-527',
    },
    {
      key: 'normalization',
      data: { covers: ARABIC_NORMALIZATION.join(' and ') },
      flags: { stored: normalizationAltersStoredContent() },
      rule: 'platform-rtl: ARABIC_NORMALIZATION, PLAT-528',
    },
    {
      key: 'number-parse',
      data: { input: input.numberInput, value: parsed === null ? '' : parsed },
      flags: { parsed: parsed !== null },
      rule: 'platform-rtl: parseLocaleNumber, PLAT-529 rule 4',
    },
  ]
}

/** One line, already in words: what the answer is and which rule produced it. */
export interface DirectionLine {
  /** Which question this line answers, so a caller can find it without matching words. */
  key: DirectionFactKey
  label: string
  value: string
  rule: string
}

/** Every line, in one text block, for a support report the person copies themselves. */
export function directionSummary(title: string, lines: readonly DirectionLine[]): string {
  return [title, ...lines.map((line) => `${line.label}: ${line.value} (${line.rule})`)].join('\n')
}
