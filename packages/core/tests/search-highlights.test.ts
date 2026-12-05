import { describe, expect, it } from 'vitest'
import {
  HIGHLIGHT_STATE_FILTERS,
  feedsReview,
  highlightResults,
  includedByFilter,
  stateKeyOf,
  type SearchableHighlight,
} from '../src/search/highlights'

function highlight(over: Partial<SearchableHighlight> = {}): SearchableHighlight {
  return {
    id: 'h1',
    documentId: 'doc-1',
    documentTitle: 'Deep Work',
    text: 'attention is the scarce resource',
    triaged: 1,
    ...over,
  }
}

const all = [
  highlight({ id: 'new', triaged: 0 }),
  highlight({ id: 'kept', triaged: 1 }),
  highlight({ id: 'discarded', triaged: 2 }),
]

describe('highlight search (LSR-004)', () => {
  it('the three states are filterable and named', () => {
    expect(HIGHLIGHT_STATE_FILTERS).toEqual(['all', 'new', 'kept', 'discarded'])
    expect(highlightResults(all, 'new').map((r) => r.id)).toEqual(['new'])
    expect(highlightResults(all, 'kept').map((r) => r.id)).toEqual(['kept'])
    expect(highlightResults(all, 'discarded').map((r) => r.id)).toEqual(['discarded'])
    expect(highlightResults(all)[0]?.stateKey).toBe('l6.search.triage.new')
    expect(stateKeyOf(2)).toBe('l6.search.triage.discarded')
  })

  it('discarded highlights are searchable but out of the default set', () => {
    expect(highlightResults(all).map((r) => r.id)).toEqual(['new', 'kept'])
    expect(includedByFilter(all[2] as SearchableHighlight, 'all')).toBe(false)
    expect(includedByFilter(all[2] as SearchableHighlight, 'discarded')).toBe(true)
  })

  it('ink strokes and images are never highlight results', () => {
    expect(highlightResults([highlight({ nonText: true })])).toHaveLength(0)
    expect(highlightResults([highlight({ text: '  ' })])).toHaveLength(0)
  })

  it('an unanchored highlight is listed with the mark, and never feeds review', () => {
    const unanchored = highlight({ needsReanchor: true })
    const [row] = highlightResults([unanchored])
    expect(row?.needsReanchor).toBe(true)
    expect(feedsReview(unanchored)).toBe(false)
    expect(feedsReview(highlight())).toBe(true)
    expect(feedsReview(highlight({ triaged: 0 }))).toBe(false)
  })

  it('a highlight with a review prompt carries the link', () => {
    const [row] = highlightResults([highlight({ promptId: 'p1' })])
    expect(row?.promptId).toBe('p1')
    expect(highlightResults([highlight()])[0]?.promptId).toBeNull()
  })
})
