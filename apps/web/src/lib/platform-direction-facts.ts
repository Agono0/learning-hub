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

/** One line of the answer: what was decided, and which rule decided it. */
export interface DirectionFact {
  key: string
  label: string
  value: string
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

const DIGIT_TEXT: Record<DigitContext, string> = {
  'user-content': 'As entered: the digits the person typed are the digits stored.',
  'ui-counter': 'The interface language\u2019s own numerals.',
  'code-or-id': 'Latin digits, always: a code, an ID or a pairing string never changes shape.',
}

/** The decisions that depend on the case in front of us. */
export function directionFacts(input: DirectionCase): DirectionFact[] {
  const parsed = parseLocaleNumber(input.numberInput)

  return [
    {
      key: 'digits',
      label: `Digits for ${input.context.replace(/-/g, ' ')}`,
      value: `${DIGIT_TEXT[input.context]} (${digitsFor(input.context, input.localeNumerals)})`,
      rule: 'platform-rtl: digitsFor, PLAT-523',
    },
    {
      key: 'mirroring',
      label: 'What mirrors',
      value: `Chrome ${chromeMirrorsInRtl() ? 'mirrors' : 'stays put'}; media content ${mediaContentMirrors() ? 'mirrors too' : 'keeps its own direction'}. The audit runs per release with ${RTL_AUDIT_REFERENCE_LOCALE} as the reference locale.`,
      rule: 'platform-rtl: chromeMirrorsInRtl, PLAT-522',
    },
    {
      key: 'missing-string',
      label: 'A string that is missing',
      value: `It falls back to ${missingStringFallback()}; a raw key ${rawKeysShip() ? 'can ship' : 'never ships'}, and a partial translation ${partialTranslationReleaseBlocker() ? 'blocks the release' : 'does not block it'}.`,
      rule: 'platform-rtl: missingStringFallback, PLAT-524',
    },
    {
      key: 'locale-change',
      label: 'Changing the language',
      value: `Applies live: a restart is ${localeChangeRequiresRestart() ? 'required' : 'not required'}, and navigation state is ${localeChangeLosesNavigationState() ? 'lost' : 'kept'}.`,
      rule: 'platform-rtl: localeChangeRequiresRestart, PLAT-525',
    },
    {
      key: 'dates',
      label: 'Dates and the week',
      value: `Dates are stored as ${storedDateFormat()}, and the calendar system is display only; the week starts by ${weekStartSource()}, including in pickers.`,
      rule: 'platform-rtl: storedDateFormat, PLAT-527',
    },
    {
      key: 'normalization',
      label: 'Arabic search normalization',
      value: `Covers ${ARABIC_NORMALIZATION.join(' and ')}, at index and query time only; it ${normalizationAltersStoredContent() ? 'alters stored content' : 'never alters stored content'}.`,
      rule: 'platform-rtl: ARABIC_NORMALIZATION, PLAT-528',
    },
    {
      key: 'number-parse',
      label: `Parsing "${input.numberInput}"`,
      value:
        parsed === null
          ? 'Not a number: it parses to nothing rather than to a guess.'
          : `Parses to ${parsed}, and is stored canonically rather than in the format it was typed.`,
      rule: 'platform-rtl: parseLocaleNumber, PLAT-529 rule 4',
    },
  ]
}

/** Every line, in one text block, for a support report the person copies themselves. */
export function directionSummary(input: DirectionCase): string {
  return [
    'How a right-to-left locale is handled',
    ...directionFacts(input).map((fact) => `${fact.label}: ${fact.value} (${fact.rule})`),
  ].join('\n')
}
