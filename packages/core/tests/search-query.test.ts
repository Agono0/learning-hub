import { describe, expect, it } from 'vitest'
import {
  MAX_LIBRARY_WORDS,
  filterChips,
  parseLibraryQuery,
  resultsLine,
  tooShort,
  typedFromChips,
} from '../src/search/query'

describe('library query (LSR-002)', () => {
  it('words are AND, and a quoted run is a phrase', () => {
    const query = parseLibraryQuery('neural network')
    expect(query.words).toEqual(['neural', 'network'])
    expect(query.phrases).toEqual([])
    const phrase = parseLibraryQuery('"neural network"')
    expect(phrase.phrases).toEqual(['neural network'])
    expect(phrase.words).toEqual([])
  })

  it('a leading minus excludes instead of searching for a minus', () => {
    expect(parseLibraryQuery('-draft').excluded).toEqual(['draft'])
    expect(parseLibraryQuery('-draft').words).toEqual([])
  })

  it('kind accepts the six source kinds and names a wrong value', () => {
    expect(parseLibraryQuery('kind:pdf').filters.kinds).toEqual(['pdf'])
    const wrong = parseLibraryQuery('kind:docx')
    expect(wrong.filters.kinds).toEqual([])
    expect(wrong.errors).toHaveLength(1)
    expect(wrong.errors[0]?.code).toBe('invalid-operator-value')
  })

  it('an unknown operator is searched as text and named in the results line', () => {
    const query = parseLibraryQuery('foo:bar')
    expect(query.unknown).toEqual(['foo'])
    expect(query.words).toContain('foo:bar')
    expect(resultsLine(query)).toEqual([{ key: 'l6.search.unknownOperator', value: 'foo' }])
  })

  it('thirteen words reports one left out', () => {
    const words = Array.from({ length: 13 }, (_, i) => `w${i}`)
    const query = parseLibraryQuery(words.join(' '))
    expect(query.words).toHaveLength(MAX_LIBRARY_WORDS)
    expect(query.droppedWords).toBe(1)
    expect(resultsLine(query)).toEqual([{ key: 'l6.search.wordsDropped', value: '1' }])
  })

  it('dates parse strictly and an impossible date is an error', () => {
    expect(parseLibraryQuery('after:2026-02-28').filters.after).toBe('2026-02-28')
    const bad = parseLibraryQuery('before:2026-02-30')
    expect(bad.filters.before).toBeNull()
    expect(bad.errors).toHaveLength(1)
  })

  it('a chip and the operator that produces it parse to the same filter', () => {
    const typed = parseLibraryQuery('kind:pdf tag:bio title:Work')
    const chips = filterChips(typed)
    expect(chips.map((c) => c.operator)).toEqual(['kind:pdf', 'tag:bio', 'title:Work'])
    const fromChips = parseLibraryQuery(typedFromChips(chips))
    expect(fromChips.filters).toEqual(typed.filters)
  })

  it('a query under three characters is a hint, not a scan', () => {
    expect(tooShort('ab')).toBe(true)
    expect(tooShort('abc')).toBe(false)
    expect(tooShort('   ')).toBe(false)
  })
})
