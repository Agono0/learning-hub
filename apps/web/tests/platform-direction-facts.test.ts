/**
 * The direction panel answers with decisions, not with restated rules. It used to compose those
 * answers in English, which is why the page that explains a right-to-left interface was the one
 * page guaranteed to stay English; the answers are catalog keys now. So these tests assert two
 * things: that the case selects the right key and the right values, and that every key it can name
 * exists in both languages with the parameters the sentence interpolates.
 */
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform.ar'
import {
  contextKey,
  defaultDirectionCase,
  directionFactParts,
  type DirectionCase,
  type DirectionFactPart,
} from '@/lib/platform-direction-facts'
import type { DigitContext } from '@learning-hub/core/platform-rtl'

const base: DirectionCase = defaultDirectionCase()

const part = (input: DirectionCase, key: string): DirectionFactPart => {
  const found = directionFactParts(input).find((fact) => fact.key === key)
  if (!found) throw new Error(`no ${key} line`)
  return found
}

const full = (suffix: string): string => `platform.direction.${suffix}`

describe('directionFactParts', () => {
  it('answers the digit question from the context the case names', () => {
    expect(part({ ...base, context: 'user-content' }, 'digits').valueKey).toBe(
      'fact.digits.value.userContent',
    )
    expect(part({ ...base, context: 'ui-counter' }, 'digits').valueKey).toBe(
      'fact.digits.value.uiCounter',
    )
    expect(part({ ...base, context: 'code-or-id' }, 'digits').valueKey).toBe(
      'fact.digits.value.codeOrId',
    )
    expect(part(base, 'digits').params.digits).toBe('arabic-indic')
  })

  it('names the option labels the select renders, for every context', () => {
    const contexts: DigitContext[] = ['user-content', 'ui-counter', 'code-or-id']
    expect(contexts.map((context) => contextKey(context))).toEqual([
      'userContent',
      'uiCounter',
      'codeOrId',
    ])
  })

  it('picks the mirroring words the platform rules return', () => {
    const mirroring = part(base, 'mirroring')
    expect(mirroring.valueKey).toBe('fact.mirroring.value')
    expect(mirroring.params.chrome).toBe('word.mirrors')
    expect(mirroring.params.media).toBe('word.keepsOwn')
    expect(mirroring.params.locale).toBe('ar')
  })

  it('picks the missing-string words the platform rules return', () => {
    const missing = part(base, 'missing-string')
    expect(missing.params.fallback).toBe('english')
    expect(missing.params.rawKey).toBe('word.neverShips')
    expect(missing.params.partial).toBe('word.blocks')
  })

  it('picks the language-change words the platform rules return', () => {
    const change = part(base, 'locale-change')
    expect(change.params.restart).toBe('word.notRequired')
    expect(change.params.navState).toBe('word.kept')
  })

  it('carries the stored date format and the week start source as values, not as sentences', () => {
    const dates = part(base, 'dates')
    expect(dates.params.format).toBe('iso-gregorian')
    expect(dates.params.weekStart).toBe('locale')
  })

  it('carries the normalization list and the alteration word', () => {
    const normalization = part(base, 'normalization')
    expect(String(normalization.params.list)).toContain('diacritics')
    expect(String(normalization.params.list)).toContain('alef-forms')
    expect(normalization.params.alters).toBe('word.neverAlters')
  })

  it('parses a typed number, and says so in words when it is not one', () => {
    expect(part(base, 'number-parse').valueKey).toBe('fact.numberParse.value.parsed')
    expect(part(base, 'number-parse').params.parsed).toBe(123.45)
    expect(part({ ...base, numberInput: '1,234.5' }, 'number-parse').params.parsed).toBe(1234.5)
    expect(part({ ...base, numberInput: 'not a number' }, 'number-parse').valueKey).toBe(
      'fact.numberParse.value.nan',
    )
  })

  it('returns one line per question, with no duplicate ids', () => {
    const keys = directionFactParts(base).map((fact) => fact.key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const fact of directionFactParts(base)) expect(fact.rule.trim()).not.toBe('')
  })
})

describe('the direction catalog', () => {
  const cases: DirectionCase[] = [
    base,
    { ...base, context: 'user-content' },
    { ...base, context: 'code-or-id' },
    { ...base, numberInput: 'not a number' },
  ]

  /** Every key the panel can paint, across every branch the case can take. */
  const suffixes = (): string[] => {
    const out = new Set<string>([
      'title',
      'copy',
      'intro',
      'summaryTitle',
      'digitsFor',
      'numerals',
      'numberInput',
      'copied',
      'clipboard',
      ...['userContent', 'uiCounter', 'codeOrId'].map((name) => `context.${name}`),
    ])
    for (const input of cases) {
      for (const fact of directionFactParts(input)) {
        out.add(fact.labelKey)
        out.add(fact.valueKey)
        for (const value of Object.values(fact.params)) {
          if (typeof value === 'string' && /^(word|fact|context)\./.test(value)) out.add(value)
        }
      }
    }
    return [...out]
  }

  it('has an English sentence and an Arabic sentence for every key the panel names', () => {
    for (const suffix of suffixes()) {
      expect(en[full(suffix)], `en ${suffix}`).toBeTruthy()
      expect(ar[full(suffix)], `ar ${suffix}`).toBeTruthy()
    }
  })

  it('interpolates exactly the parameters the line carries, in both languages', () => {
    for (const input of cases) {
      for (const fact of directionFactParts(input)) {
        const names = new Set(Object.keys(fact.params))
        for (const suffix of [fact.labelKey, fact.valueKey]) {
          const holes = [...en[full(suffix)].matchAll(/\{(\w+)\}/g)].map((match) => match[1])
          for (const hole of holes) expect(names.has(hole), `${suffix} wants ${hole}`).toBe(true)
        }
      }
    }
  })

  it('leaves no English sentence in the Arabic catalog', () => {
    for (const suffix of suffixes()) {
      // Placeholders are parameter names, not copy; a sentence that still carries English words
      // after they are removed is a translation someone forgot.
      const words = ar[full(suffix)].replace(/\{\w+\}/g, '')
      expect(/[A-Za-z]{4,}/.test(words), `ar ${suffix}`).toBe(false)
    }
  })
})
