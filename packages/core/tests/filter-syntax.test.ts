/**
 * The QRY-002 filter-syntax parser (spec 17.22). These are the acceptance cases from the spec's
 * test plan plus the documented edge decisions in the module header.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_HAS_VALUES,
  DEFAULT_SEARCH_KINDS,
  MAX_FREE_TERMS,
  formatQuery,
  isValidDateValue,
  parseSearchQuery,
  toAsciiDigits,
} from '../src/capture/filter-syntax'

describe('parseSearchQuery', () => {
  it('parse_tag_filter: a key:value word becomes a filter, not a term', () => {
    const p = parseSearchQuery('tag:biology neural')
    expect(p.filters).toEqual([{ key: 'tag', value: 'biology' }])
    expect(p.terms).toEqual(['neural'])
    expect(p.problems).toEqual([])
  })

  it('parse_quoted_value: tag:"deep work" keeps the space in one value', () => {
    const p = parseSearchQuery('tag:"deep work" neural')
    expect(p.filters).toEqual([{ key: 'tag', value: 'deep work' }])
    expect(p.terms).toEqual(['neural'])
  })

  it('parse_phrase: a quoted free-text part is one phrase, not two terms', () => {
    const p = parseSearchQuery('"spaced repetition" neural')
    expect(p.phrases).toEqual(['spaced repetition'])
    expect(p.terms).toEqual(['neural'])
  })

  it('parse_exclusion: a leading minus excludes the word', () => {
    const p = parseSearchQuery('neural -network')
    expect(p.terms).toEqual(['neural'])
    expect(p.excluded).toEqual(['network'])
  })

  it('parse_before_after_dates: both date filters apply, Arabic-Indic digits convert', () => {
    const p = parseSearchQuery('before:2026-01-01 after:٢٠٢٥-١٢-٠١')
    expect(p.filters).toEqual([
      { key: 'before', value: '2026-01-01' },
      { key: 'after', value: '2025-12-01' },
    ])
    expect(p.problems).toEqual([])
  })

  it('parse_invalid_date_problem: an invalid value is dropped, the rest still runs', () => {
    const p = parseSearchQuery('before:yesterday neural')
    expect(p.filters).toEqual([])
    expect(p.terms).toEqual(['neural'])
    expect(p.problems).toEqual([{ type: 'invalid-value', key: 'before', value: 'yesterday' }])
  })

  it('a shaped but impossible date (2026-02-30) is invalid too', () => {
    expect(isValidDateValue('2026-02-30')).toBe(false)
    expect(isValidDateValue('2026-02-28')).toBe(true)
    const p = parseSearchQuery('after:2026-13-01')
    expect(p.problems).toEqual([{ type: 'invalid-value', key: 'after', value: '2026-13-01' }])
  })

  it('parse_unknown_key_text: foo:bar stays searchable text with an unknown-key hint', () => {
    const p = parseSearchQuery('foo:bar neural')
    expect(p.filters).toEqual([])
    expect(p.terms).toEqual(['foo:bar', 'neural'])
    expect(p.problems).toEqual([{ type: 'unknown-key', key: 'foo', text: 'foo:bar' }])
  })

  it('parse_kind_not_in_list_problem: kind:cats is invalid with no suggestion, kind:Note normalizes', () => {
    const bad = parseSearchQuery('kind:cats')
    expect(bad.filters).toEqual([])
    expect(bad.problems[0]).toMatchObject({ type: 'invalid-value', key: 'kind', value: 'cats' })
    const good = parseSearchQuery('kind:Note')
    expect(good.filters).toEqual([{ key: 'kind', value: 'note' }])
  })

  it('a unique prefix is suggested for a misspelled kind', () => {
    const p = parseSearchQuery('kind:joournal')
    expect(p.problems[0]?.type).toBe('invalid-value')
    const prefix = parseSearchQuery('kind:journa')
    expect(prefix.problems[0]).toMatchObject({ suggestion: 'journal' })
  })

  it('has: accepts file, highlight and link, case-insensitively, and rejects the rest', () => {
    expect(parseSearchQuery('has:File').filters).toEqual([{ key: 'has', value: 'file' }])
    const bad = parseSearchQuery('has:picture')
    expect(bad.filters).toEqual([])
    expect(bad.problems[0]).toMatchObject({ type: 'invalid-value', key: 'has', value: 'picture' })
  })

  it('the 6-term cap applies to free-text terms only', () => {
    const p = parseSearchQuery('tag:bio a b c d e f g h -x "p q"')
    expect(p.terms).toHaveLength(MAX_FREE_TERMS)
    expect(p.terms).toEqual(['a', 'b', 'c', 'd', 'e', 'f'])
    expect(p.filters).toHaveLength(1)
    expect(p.phrases).toEqual(['p q'])
    expect(p.excluded).toEqual(['x'])
  })

  it('roundtrip_chips_to_text_and_back: formatQuery re-parses to the same parts', () => {
    const first = parseSearchQuery(
      'tag:"deep work" before:2026-01-01 "spaced repetition" neural -network',
    )
    const second = parseSearchQuery(formatQuery(first))
    expect(second).toEqual(first)
    expect(formatQuery(first)).toBe(
      'tag:"deep work" before:2026-01-01 "spaced repetition" neural -network',
    )
  })

  it('arabic_terms_unchanged: Arabic words pass through as terms', () => {
    const p = parseSearchQuery('سلام عالم')
    expect(p.terms).toEqual(['سلام', 'عالم'])
    expect(p.problems).toEqual([])
  })

  it('a known key with an empty value is plain text without a problem (mid-typing)', () => {
    const p = parseSearchQuery('tag: neural')
    expect(p.filters).toEqual([])
    expect(p.terms).toEqual(['tag:', 'neural'])
    expect(p.problems).toEqual([])
  })

  it('a minus before a filter word excludes the literal text (no negated filters)', () => {
    const p = parseSearchQuery('-tag:x')
    expect(p.filters).toEqual([])
    expect(p.excluded).toEqual(['tag:x'])
  })

  it('control characters separate words instead of crashing', () => {
    const p = parseSearchQuery('one\x07two')
    expect(p.terms).toEqual(['one', 'two'])
  })

  it('never throws on pathological input', () => {
    expect(() => parseSearchQuery('"""---:::  :::"')).not.toThrow()
    expect(() => parseSearchQuery('')).not.toThrow()
    expect(parseSearchQuery('')).toEqual({
      terms: [],
      phrases: [],
      excluded: [],
      filters: [],
      problems: [],
    })
  })

  it('defaults cover the documented 18 kinds and 3 has-values', () => {
    expect(DEFAULT_SEARCH_KINDS).toHaveLength(18)
    expect(DEFAULT_HAS_VALUES).toEqual(['file', 'highlight', 'link'])
  })

  it('toAsciiDigits converts both Arabic-Indic blocks and leaves ASCII alone', () => {
    expect(toAsciiDigits('٢٠٢٦')).toBe('2026')
    expect(toAsciiDigits('۲۰۲۶')).toBe('2026')
    expect(toAsciiDigits('2026')).toBe('2026')
  })
})
