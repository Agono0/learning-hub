import { describe, expect, it } from 'vitest'
import { findTermMatches, makeTerm, planDictionaryLookup, searchTerms } from '../src/terms'

const NOW = '2026-12-02T00:00:00Z'

describe('TXM-002 term highlighting', () => {
  it('finds a term and points at the original offsets', () => {
    const term = makeTerm({ term: 'spacing', documentId: 'd' }, NOW)
    const text = 'The spacing effect is real.'
    const matches = findTermMatches(text, [term])
    expect(matches).toHaveLength(1)
    expect(text.slice(matches[0]!.start, matches[0]!.end)).toBe('spacing')
  })

  it('matches Arabic written with diacritics against a term without them', () => {
    const term = makeTerm({ term: 'التباعد', documentId: 'd' }, NOW)
    const text = 'درستُ التَّباعد اليوم'
    const matches = findTermMatches(text, [term])
    expect(matches).toHaveLength(1)
    expect(text.slice(matches[0]!.start, matches[0]!.end)).toBe('التَّباعد')
  })

  it('prefers the longer term where two overlap', () => {
    const long = makeTerm({ term: 'retrieval practice', documentId: 'd' }, NOW)
    const short = makeTerm({ term: 'practice', documentId: 'd' }, NOW)
    const text = 'retrieval practice works'
    const matches = findTermMatches(text, [short, long])
    expect(matches).toHaveLength(1)
    expect(matches[0]!.termId).toBe(long.id)
  })

  it('stops at the match cap instead of scanning a whole book', () => {
    const term = makeTerm({ term: 'spacing', documentId: 'd' }, NOW)
    const text = Array.from({ length: 40 }, () => 'spacing').join(' ')
    expect(findTermMatches(text, [term], { maxMatches: 5 })).toHaveLength(5)
  })

  it('ignores a one letter term', () => {
    const term = makeTerm({ term: 'a', documentId: 'd' }, NOW)
    expect(findTermMatches('a cat sat', [term])).toHaveLength(0)
  })

  it('returns nothing for empty text or no terms', () => {
    const term = makeTerm({ term: 'spacing', documentId: 'd' }, NOW)
    expect(findTermMatches('', [term])).toEqual([])
    expect(findTermMatches('spacing', [])).toEqual([])
  })
})

describe('TXM-008 term search and filters', () => {
  const terms = [
    makeTerm(
      {
        term: 'spacing',
        definition: 'Gaps between sessions.',
        tags: ['memory'],
        courseId: 'c1',
        documentId: 'doc-1',
      },
      NOW,
    ),
    makeTerm(
      {
        term: 'interleaving',
        definition: 'Mixing topics.',
        tags: ['memory', 'exam'],
        courseId: 'c1',
        documentId: 'doc-2',
      },
      NOW,
    ),
    makeTerm(
      {
        term: 'elaboration',
        definition: 'Explaining why.',
        tags: ['exam'],
        courseId: 'c2',
        documentId: 'doc-3',
      },
      NOW,
    ),
  ]

  it('filters combine', () => {
    expect(searchTerms(terms, { courseId: 'c1', tag: 'exam' }).items.map((t) => t.term)).toEqual([
      'interleaving',
    ])
  })

  it('searches the term and the definition', () => {
    expect(searchTerms(terms, { text: 'mixing' }).items.map((t) => t.term)).toEqual([
      'interleaving',
    ])
    expect(searchTerms(terms, { text: 'spacing' }).items.map((t) => t.term)).toEqual(['spacing'])
  })

  it('searches Arabic without its diacritics', () => {
    const arabic = [makeTerm({ term: 'التَّباعد', definition: 'فواصل.', documentId: 'd' }, NOW)]
    expect(searchTerms(arabic, { text: 'التباعد' }).items).toHaveLength(1)
  })

  it('counts the filtered set by course, tag and document', () => {
    const counts = searchTerms(terms, {}).counts
    expect(counts.byCourse).toEqual({ c1: 2, c2: 1 })
    expect(counts.byTag).toEqual({ memory: 2, exam: 2 })
    expect(counts.byDocument).toEqual({ 'doc-1': 1, 'doc-2': 1, 'doc-3': 1 })
  })
})

describe('TXM-003 dictionary lookup', () => {
  it('plans a lookup in the chosen language', () => {
    expect(planDictionaryLookup(' spacing ', { language: 'en' })).toEqual({
      status: 'lookup',
      term: 'spacing',
      language: 'en',
    })
  })

  it('falls back with a message instead of a blank panel when the platform has none', () => {
    expect(planDictionaryLookup('spacing', { language: 'ar', available: false }).status).toBe(
      'fallback',
    )
    expect(planDictionaryLookup('   ', { language: 'ar' }).status).toBe('fallback')
  })
})
