import { describe, expect, it } from 'vitest'
import {
  filterHighlights,
  flatOrder,
  groupByPart,
  highlightCounts,
  type PartHighlight,
} from '../src/chunks/highlights'
import type { PageRange } from '../src/chunks/split'

const ABC: PageRange[] = [
  { id: 'a', name: 'A', start: 1, end: 30 },
  { id: 'b', name: 'B', start: 31, end: 70 },
  { id: 'c', name: 'C', start: 71, end: 100 },
]

const HIGHLIGHTS: PartHighlight[] = [
  { id: 'h3', page: 75, text: 'third' },
  { id: 'h1', page: 5, text: 'first' },
  { id: 'h2', page: 40, text: 'Second point' },
]

describe('grouping (TKN-006 rules 1 and 2)', () => {
  it('groups by part in part order, with each group in page order', () => {
    const groups = groupByPart(ABC, HIGHLIGHTS)
    expect(groups.map((group) => group.name)).toEqual(['A', 'B', 'C'])
    expect(groups.map((group) => group.count)).toEqual([1, 1, 1])
    expect(groups[2]!.items[0]!.id).toBe('h3')
  })

  it('keeps a highlight on a page no part covers in an unfiled group and counts it', () => {
    const withGap = groupByPart(ABC, [...HIGHLIGHTS, { id: 'h4', page: 65, text: 'gap' }])
    expect(withGap.map((group) => group.partId)).toEqual(['a', 'b', 'c'])
    const edited = groupByPart(
      [{ ...ABC[0]!, end: 60 }, ABC[2]!],
      [...HIGHLIGHTS, { id: 'h4', page: 65, text: 'gap' }],
    )
    expect(edited[edited.length - 1]!.partId).toBeNull()
    expect(edited[edited.length - 1]!.count).toBe(1)
    expect(highlightCounts([{ ...ABC[0]!, end: 60 }, ABC[2]!], [...HIGHLIGHTS]).total).toBe(3)
  })
})

describe('filtering (TKN-006 rule 3)', () => {
  it('filters by part, by page window and by text', () => {
    expect(filterHighlights(HIGHLIGHTS, ABC, { partId: 'b' }).map((h) => h.id)).toEqual(['h2'])
    expect(filterHighlights(HIGHLIGHTS, ABC, { fromPage: 6, toPage: 74 }).map((h) => h.id)).toEqual(
      ['h2'],
    )
    expect(filterHighlights(HIGHLIGHTS, ABC, { query: 'second' }).map((h) => h.id)).toEqual(['h2'])
  })

  it('filters the unfiled ones by a null part id', () => {
    const withGap = [...HIGHLIGHTS, { id: 'h4', page: 65, text: 'gap' }]
    const trimmed = [{ ...ABC[0]!, end: 60 }, ABC[2]!]
    expect(filterHighlights(withGap, trimmed, { partId: null }).map((h) => h.id)).toEqual(['h4'])
  })
})

describe('walking the list (TKN-006 rule 5)', () => {
  it('flattens the groups in part order, each group by page', () => {
    expect(flatOrder(groupByPart(ABC, HIGHLIGHTS)).map((h) => h.id)).toEqual(['h1', 'h2', 'h3'])
  })
})
