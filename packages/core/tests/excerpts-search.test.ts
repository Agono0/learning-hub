import { describe, expect, it } from 'vitest'
import { searchExcerpts } from '../src/excerpts/search'
import type { SearchableExcerpt } from '../src/excerpts/search'

const items: SearchableExcerpt[] = [
  {
    id: 'e1',
    text: 'أساسيات القراءة تبني الفهم',
    comment: 'chapter two',
    sourceId: 'd1',
    tags: ['ethics'],
    dayKey: '2026-11-20',
  },
  {
    id: 'e2',
    text: 'Reading widely is not reading well',
    comment: 'a note',
    sourceId: 'd2',
    tags: ['method'],
    dayKey: '2026-12-01',
  },
]

describe('quote search (QTA-007)', () => {
  it('returns everything for an empty filter', () => {
    expect(searchExcerpts(items, {}).map((h) => h.id)).toEqual(['e1', 'e2'])
  })

  it('combines filters rather than letting the last one win', () => {
    expect(searchExcerpts(items, { tag: 'method', sourceId: 'd1' })).toEqual([])
    expect(searchExcerpts(items, { tag: 'method', sourceId: 'd2' }).map((h) => h.id)).toEqual([
      'e2',
    ])
  })

  it('matches Arabic through a spelling variant and reports the range to highlight', () => {
    const hits = searchExcerpts(items, { text: 'اساسيات' })
    expect(hits.map((h) => h.id)).toEqual(['e1'])
    expect(hits[0]!.match).not.toBeNull()
  })

  it('searches the comment when the quote does not contain the words', () => {
    const hits = searchExcerpts(items, { text: 'chapter two' })
    expect(hits).toEqual([{ id: 'e1', match: null }])
  })

  it('treats the day range as inclusive on both ends', () => {
    expect(
      searchExcerpts(items, { fromDayKey: '2026-11-20', toDayKey: '2026-11-20' }).map((h) => h.id),
    ).toEqual(['e1'])
    expect(searchExcerpts(items, { fromDayKey: '2026-11-21' }).map((h) => h.id)).toEqual(['e2'])
  })
})
