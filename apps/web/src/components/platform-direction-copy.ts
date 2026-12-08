/**
 * The words the direction panel shows (spec 25, T4; #2743).
 *
 * The rules live in `platform-direction-facts.ts` and answer with values and flags. This file is the
 * only place those become sentences, and every one of them is a literal `t('c6.direction....')` call
 * so `gen-surface-catalogs` can see the keys: it cannot see a key held in a variable, and a key it
 * cannot see is a key the surface paints raw.
 *
 * It sits in `src/components` rather than beside the rules because the generated subset is per
 * surface directory, and the panel is what paints these keys.
 */
import {
  directionFacts,
  type DirectionCase,
  type DirectionFact,
  type DirectionLine,
} from '@/lib/platform-direction-facts'
import type { DigitContext } from '@learning-hub/core/platform-rtl'

/** The translator the sentence builder takes: a catalog key and its params, out comes the words. */
export type DirectionTranslate = (key: string, params?: Record<string, string | number>) => string

/** The three kinds of text the digit question can be about, in the order the select lists them. */
export const CONTEXTS: readonly DigitContext[] = ['user-content', 'ui-counter', 'code-or-id']

/** The label and the answer for one fact, in words. */
function factLines(fact: DirectionFact, t: DirectionTranslate): { label: string; value: string } {
  switch (fact.key) {
    case 'digits': {
      const digits = String(fact.data.digits)
      switch (fact.flags.context ?? 'ui-counter') {
        case 'user-content':
          return {
            label: t('c6.direction.digits.label', {
              context: t('c6.direction.context.user-content'),
            }),
            value: t('c6.direction.digits.value', {
              sentence: t('c6.direction.digits.user-content'),
              digits,
            }),
          }
        case 'code-or-id':
          return {
            label: t('c6.direction.digits.label', {
              context: t('c6.direction.context.code-or-id'),
            }),
            value: t('c6.direction.digits.value', {
              sentence: t('c6.direction.digits.code-or-id'),
              digits,
            }),
          }
        case 'ui-counter':
          return {
            label: t('c6.direction.digits.label', {
              context: t('c6.direction.context.ui-counter'),
            }),
            value: t('c6.direction.digits.value', {
              sentence: t('c6.direction.digits.ui-counter'),
              digits,
            }),
          }
      }
    }
    case 'mirroring':
      return {
        label: t('c6.direction.mirroring.label'),
        value: t('c6.direction.mirroring.value', {
          chrome: fact.flags.chrome ? t('c6.direction.mirrors') : t('c6.direction.staysPut'),
          media: fact.flags.media ? t('c6.direction.mediaMirrors') : t('c6.direction.mediaKeeps'),
          locale: String(fact.data.locale),
        }),
      }
    case 'missing-string':
      return {
        label: t('c6.direction.missing.label'),
        value: t('c6.direction.missing.value', {
          fallback: String(fact.data.fallback),
          rawKey: fact.flags.rawKey ? t('c6.direction.rawKeyShips') : t('c6.direction.rawKeyNever'),
          partial: fact.flags.partial
            ? t('c6.direction.partialBlocks')
            : t('c6.direction.partialDoesNotBlock'),
        }),
      }
    case 'locale-change':
      return {
        label: t('c6.direction.localeChange.label'),
        value: t('c6.direction.localeChange.value', {
          restart: fact.flags.restart
            ? t('c6.direction.restartRequired')
            : t('c6.direction.restartNotRequired'),
          navigation: fact.flags.navigation
            ? t('c6.direction.navigationLost')
            : t('c6.direction.navigationKept'),
        }),
      }
    case 'dates':
      return {
        label: t('c6.direction.dates.label'),
        value: t('c6.direction.dates.value', {
          format: String(fact.data.format),
          weekStart: String(fact.data.weekStart),
        }),
      }
    case 'normalization':
      return {
        label: t('c6.direction.normalization.label'),
        value: t('c6.direction.normalization.value', {
          covers: String(fact.data.covers),
          stored: fact.flags.stored
            ? t('c6.direction.normalization.alters')
            : t('c6.direction.normalization.never'),
        }),
      }
    case 'number-parse':
      return {
        label: t('c6.direction.numberParse.label', { input: String(fact.data.input) }),
        value: fact.flags.parsed
          ? t('c6.direction.numberParse.value', { value: String(fact.data.value) })
          : t('c6.direction.numberParse.none'),
      }
  }
  const unhandled: never = fact.key
  throw new Error(`unhandled direction fact: ${String(unhandled)}`)
}

/** The whole answer, in words, for the panel and for the copied summary. */
export function directionLines(input: DirectionCase, t: DirectionTranslate): DirectionLine[] {
  return directionFacts(input).map((fact) => ({
    key: fact.key,
    ...factLines(fact, t),
    rule: fact.rule,
  }))
}
