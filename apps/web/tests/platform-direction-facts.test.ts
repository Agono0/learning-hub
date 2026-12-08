/**
 * The direction panel answers with decisions, not with restated rules, so the tests assert them
 * across the three digit contexts and the numbers people actually type: an Arabic-formatted number,
 * a plain one, and something that is not a number at all.
 *
 * Since #2743 the rules carry no words at all: `directionFacts` answers with values and flags, and
 * `directionLines` turns them into sentences through literal catalog calls. The translator here is
 * the English lane catalog with `{param}` interpolation, which is what the panel does through
 * `useAppTranslator`, so these assertions read the sentence a person actually sees.
 */
import { describe, expect, it } from 'vitest'
import { en as platformServer } from '@learning-hub/core/i18n/catalogs/lanes/c6-platform-server'
import {
  defaultDirectionCase,
  directionSummary,
  type DirectionCase,
  type DirectionFactKey,
} from '@/lib/platform-direction-facts'
import { directionLines, type DirectionTranslate } from '@/components/platform-direction-copy'

const base: DirectionCase = defaultDirectionCase()

/** The English catalog with its params filled in, and a missing key named rather than hidden. */
const t: DirectionTranslate = (key, params = {}) => {
  const message = platformServer[key] ?? `MISSING:${key}`
  return message.replace(/\{(\w+)\}/g, (whole, name: string) =>
    params[name] === undefined ? whole : String(params[name]),
  )
}

const line = (input: DirectionCase, key: DirectionFactKey) =>
  directionLines(input, t).find((candidate) => candidate.key === key)

const value = (input: DirectionCase, key: DirectionFactKey): string => line(input, key)?.value ?? ''
const label = (input: DirectionCase, key: DirectionFactKey): string => line(input, key)?.label ?? ''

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
    expect(value({ ...base, context: 'code-or-id' }, 'digits')).toContain('latin')
  })

  it('names the digit context in the line it answers', () => {
    expect(label({ ...base, context: 'user-content' }, 'digits')).toBe(
      'Digits for Text the person typed',
    )
  })

  it('mirrors chrome and not media, and audits against Arabic', () => {
    const mirroring = value(base, 'mirroring')
    expect(mirroring).toContain('Chrome mirrors')
    expect(mirroring).toContain('keeps its own direction')
    expect(mirroring).toContain('ar as the reference locale')
  })

  it('falls back to English, ships no raw keys, and blocks a release on partial translation', () => {
    const missing = value(base, 'missing-string')
    expect(missing).toContain('falls back to english')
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
    expect(dates).toContain('iso-gregorian')
    expect(dates).toContain('display only')
    expect(dates).toContain('starts by locale')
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

  it('paints every line from the catalog, so no English is left in the rules', () => {
    for (const candidate of directionLines(base, t)) {
      expect(candidate.label).not.toContain('MISSING:')
      expect(candidate.value).not.toContain('MISSING:')
      expect(candidate.label.trim()).not.toBe('')
      expect(candidate.value.trim()).not.toBe('')
      expect(candidate.rule.trim()).not.toBe('')
    }
  })
})

describe('directionSummary', () => {
  it('carries every line with the rule that produced it, and no duplicate questions', () => {
    const lines = directionLines(base, t)
    const summary = directionSummary(t('c6.direction.summary.title'), lines)
    for (const candidate of lines) {
      expect(summary).toContain(`${candidate.label}: ${candidate.value} (${candidate.rule})`)
    }
    expect(summary.startsWith(t('c6.direction.summary.title'))).toBe(true)
    const keys = lines.map((candidate) => candidate.key)
    expect(new Set(keys).size).toBe(keys.length)
  })
})
