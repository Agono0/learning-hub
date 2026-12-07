/**
 * The direction panel answers with decisions, not with restated rules, so the tests assert them
 * across the three digit contexts and the numbers people actually type: an Arabic-formatted number,
 * a plain one, and something that is not a number at all.
 */
import { describe, expect, it } from 'vitest'
import { renderMessage } from '@learning-hub/core/i18n/message'
import { createAppTranslator } from '@/lib/app-translator'
import '../src/components/shared-lane-catalogs'
import {
  defaultDirectionCase,
  directionFacts,
  directionSummary,
  type DirectionCase,
} from '@/lib/platform-direction-facts'

const base: DirectionCase = defaultDirectionCase()

/** The reader's language, built the way a panel builds it: the lane is loaded, English is asked for. */
const t = createAppTranslator('en', 'auto')

/** One fact's answer as the panel writes it. */
const value = (input: DirectionCase, key: string): string => {
  const fact = directionFacts(input).find((entry) => entry.key === key)
  return fact === undefined ? '' : renderMessage(fact.value, t.t)
}

describe('directionFacts', () => {
  it('keeps entered digits, uses locale numerals for counters, and Latin digits for codes', () => {
    expect(value({ ...base, context: 'user-content' }, 'digits')).toContain(
      'the digits the person typed are the digits stored',
    )
    expect(value({ ...base, context: 'user-content' }, 'digits')).toContain('as-entered')
    expect(value({ ...base, context: 'ui-counter' }, 'digits')).toContain('own numerals')
    expect(value({ ...base, context: 'ui-counter' }, 'digits')).toContain('arabic-indic')
    expect(value({ ...base, context: 'code-or-id' }, 'digits')).toContain(
      'a code, an ID or a pairing string never changes shape',
    )
    expect(value({ ...base, context: 'code-or-id' }, 'digits')).toContain('Latin')
  })

  it('mirrors chrome and not media, and audits against Arabic', () => {
    const mirroring = value(base, 'mirroring')
    expect(mirroring).toContain('Chrome mirrors')
    expect(mirroring).toContain('keeps its own direction')
    expect(mirroring).toContain('ar as the reference locale')
  })

  it('falls back to English, ships no raw keys, and blocks a release on partial translation', () => {
    const missing = value(base, 'missing-string')
    expect(missing).toContain('falls back to English')
    expect(missing).toContain('never ships')
    expect(missing).toContain('blocks the release')
  })

  it('applies a language change live without losing navigation', () => {
    const change = value(base, 'locale-change')
    expect(change).toContain('a restart is not required')
    expect(change).toContain('navigation state is kept')
  })

  it('stores dates as ISO Gregorian and starts the week by locale', () => {
    const dates = value(base, 'dates')
    expect(dates).toContain('ISO Gregorian')
    expect(dates).toContain('display only')
    expect(dates).toContain('starts by the locale')
  })

  it('normalizes diacritics and alef forms without touching stored content', () => {
    const normalization = value(base, 'normalization')
    expect(normalization).toContain('diacritics and alef-forms')
    expect(normalization).toContain('never alters stored content')
  })

  it('parses an Arabic-formatted number into its canonical value', () => {
    expect(value(base, 'number-parse')).toContain('Parses to 123.45')
    expect(value({ ...base, numberInput: '1,234.5' }, 'number-parse')).toContain('Parses to 1234.5')
  })

  it('returns nothing rather than a guess when the text is not a number', () => {
    expect(value({ ...base, numberInput: 'not a number' }, 'number-parse')).toBe(
      'Not a number: it parses to nothing rather than to a guess.',
    )
  })
})

describe('directionSummary', () => {
  it('carries every line with the rule that produced it, and no duplicate keys', () => {
    const summary = directionSummary(base, t.t)
    const facts = directionFacts(base)
    for (const fact of facts) {
      expect(summary).toContain(
        `${renderMessage(fact.label, t.t)}: ${renderMessage(fact.value, t.t)}`,
      )
      expect(renderMessage(fact.value, t.t).trim()).not.toBe('')
      expect(fact.rule.trim()).not.toBe('')
    }
    const keys = facts.map((fact) => fact.key)
    expect(new Set(keys).size).toBe(keys.length)
  })
})
