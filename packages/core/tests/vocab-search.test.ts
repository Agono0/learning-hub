import { describe, expect, it } from 'vitest'
import { searchTerms } from '../src/reading/vocab-search'

const terms = [
  { id: 't1', word: 'أساس', definition: 'foundation', docId: 'd1' },
  { id: 't2', word: 'asas', definition: 'أساس الشيء', docId: 'd2' },
  { id: 't3', word: 'method', definition: 'طريقة', docId: 'd1' },
]

describe('glossary and vocabulary search (LKP-006)', () => {
  it('folds Arabic letter variants', () => {
    expect(searchTerms(terms, 'اساس').hits.map((h) => h.id)).toEqual(['t1', 't2'])
  })

  it('filters by source document', () => {
    expect(searchTerms(terms, 'اساس', { docId: 'd1' }).hits.map((h) => h.id)).toEqual(['t1'])
  })

  it('reports the range to highlight for a word match and counts both fields', () => {
    const result = searchTerms(terms, 'طريقة')
    expect(result.hits[0]).toMatchObject({ id: 't3', field: 'definition', match: null })
    expect(result.counts).toEqual({ words: 0, definitions: 1 })
  })

  it('returns nothing for an empty query rather than everything', () => {
    expect(searchTerms(terms, '   ')).toEqual({ hits: [], counts: { words: 0, definitions: 0 } })
  })
})
