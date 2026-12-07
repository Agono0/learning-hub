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
import { message, renderMessage, type Message } from '@learning-hub/core/i18n/message'

/** The translator's key function, as a screen hands it in. */
export type Translate = (key: string, params?: Record<string, string | number>) => string

/**
 * One line of the answer: what was decided, and which rule decided it.
 *
 * The label and the value are catalog messages, not sentences: this module knows the rule and the
 * numbers, and the screen knows the language. A reader who switches to Arabic gets the same
 * decisions in Arabic rather than an Arabic frame around English prose.
 */
export interface DirectionFact {
  key: string
  label: Message
  value: Message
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

/** The sentence that answers each digit context, and the words the label names it with. */
const DIGIT_TEXT: Record<DigitContext, string> = {
  'user-content': 'platform.direction.fact.digits.userContent',
  'ui-counter': 'platform.direction.fact.digits.uiCounter',
  'code-or-id': 'platform.direction.fact.digits.codeOrId',
}

const CONTEXT_WORD: Record<DigitContext, string> = {
  'user-content': 'platform.direction.word.userContent',
  'ui-counter': 'platform.direction.word.uiCounter',
  'code-or-id': 'platform.direction.word.codeOrId',
}

/** The words a rule hands back as a token, in the reader's language. */
const DIGIT_TOKEN: Record<string, string> = {
  latin: 'platform.direction.token.latin',
  'as-entered': 'platform.direction.token.asEntered',
}

const FALLBACK_TOKEN: Record<string, string> = {
  english: 'platform.direction.token.english',
}

const DATE_FORMAT_TOKEN: Record<string, string> = {
  'iso-gregorian': 'platform.direction.token.isoGregorian',
}

const WEEK_START_TOKEN: Record<string, string> = {
  locale: 'platform.direction.token.locale',
}

const NORMALIZATION_WORD: Record<string, string> = {
  diacritics: 'platform.direction.word.diacritics',
  'alef-forms': 'platform.direction.word.alefForms',
}

/** A token the rule owns, said as a word; an unknown token stays as it is. */
function word(table: Record<string, string>, token: string): Message {
  return message(table[token] ?? 'platform.direction.token.literal', { token })
}

/** The sentence a flag picks, so a new case is an entry rather than another branch. */
function either(flag: boolean, yes: string, no: string): Message {
  return message(flag ? yes : no)
}

/** The decisions that depend on the case in front of us. */
export function directionFacts(input: DirectionCase): DirectionFact[] {
  const parsed = parseLocaleNumber(input.numberInput)

  return [
    {
      key: 'digits',
      label: message('platform.direction.fact.digits.label', {
        context: message(CONTEXT_WORD[input.context]),
      }),
      value: message('platform.direction.fact.digits.value', {
        text: message(DIGIT_TEXT[input.context]),
        numerals: word(DIGIT_TOKEN, digitsFor(input.context, input.localeNumerals)),
      }),
      rule: 'platform-rtl: digitsFor, PLAT-523',
    },
    {
      key: 'mirroring',
      label: message('platform.direction.fact.mirroring.label'),
      value: message('platform.direction.fact.mirroring.value', {
        chrome: either(
          chromeMirrorsInRtl(),
          'platform.direction.frag.mirrors',
          'platform.direction.frag.staysPut',
        ),
        media: either(
          mediaContentMirrors(),
          'platform.direction.frag.mediaMirrors',
          'platform.direction.frag.mediaKeepsDirection',
        ),
        locale: RTL_AUDIT_REFERENCE_LOCALE,
      }),
      rule: 'platform-rtl: chromeMirrorsInRtl, PLAT-522',
    },
    {
      key: 'missing-string',
      label: message('platform.direction.fact.missingString.label'),
      value: message('platform.direction.fact.missingString.value', {
        fallback: word(FALLBACK_TOKEN, missingStringFallback()),
        rawKeys: either(
          rawKeysShip(),
          'platform.direction.frag.canShip',
          'platform.direction.frag.neverShips',
        ),
        partial: either(
          partialTranslationReleaseBlocker(),
          'platform.direction.frag.blocksRelease',
          'platform.direction.frag.doesNotBlockRelease',
        ),
      }),
      rule: 'platform-rtl: missingStringFallback, PLAT-524',
    },
    {
      key: 'locale-change',
      label: message('platform.direction.fact.localeChange.label'),
      value: message('platform.direction.fact.localeChange.value', {
        restart: either(
          localeChangeRequiresRestart(),
          'platform.direction.frag.required',
          'platform.direction.frag.notRequired',
        ),
        navigation: either(
          localeChangeLosesNavigationState(),
          'platform.direction.frag.lost',
          'platform.direction.frag.kept',
        ),
      }),
      rule: 'platform-rtl: localeChangeRequiresRestart, PLAT-525',
    },
    {
      key: 'dates',
      label: message('platform.direction.fact.dates.label'),
      value: message('platform.direction.fact.dates.value', {
        format: word(DATE_FORMAT_TOKEN, storedDateFormat()),
        weekStart: word(WEEK_START_TOKEN, weekStartSource()),
      }),
      rule: 'platform-rtl: storedDateFormat, PLAT-527',
    },
    {
      key: 'normalization',
      label: message('platform.direction.fact.normalization.label'),
      value: message('platform.direction.fact.normalization.value', {
        covers: ARABIC_NORMALIZATION.map((entry) => word(NORMALIZATION_WORD, entry)),
        alters: either(
          normalizationAltersStoredContent(),
          'platform.direction.frag.alters',
          'platform.direction.frag.neverAlters',
        ),
      }),
      rule: 'platform-rtl: ARABIC_NORMALIZATION, PLAT-528',
    },
    {
      key: 'number-parse',
      label: message('platform.direction.fact.numberParse.label', { input: input.numberInput }),
      value:
        parsed === null
          ? message('platform.direction.fact.numberParse.notANumber')
          : message('platform.direction.fact.numberParse.value', { value: parsed }),
      rule: 'platform-rtl: parseLocaleNumber, PLAT-529 rule 4',
    },
  ]
}

/**
 * Every line, in one text block, for a support report the person copies themselves.
 *
 * The block is copied for a support report, so it is written in the reader's language: the caller
 * hands in its translator rather than receiving English it cannot re-language.
 */
export function directionSummary(input: DirectionCase, t: Translate): string {
  return [
    t('platform.direction.summary.title'),
    ...directionFacts(input).map((fact) =>
      t('platform.direction.summary.line', {
        label: renderMessage(fact.label, t),
        value: renderMessage(fact.value, t),
        rule: fact.rule,
      }),
    ),
  ].join('\n')
}
