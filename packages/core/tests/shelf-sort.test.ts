import { describe, expect, it } from 'vitest'
import { filterCounts, filterShelf, restorePrefs, sortShelf } from '../src/shelf/sort'
import type { ShelfRow } from '../src/shelf/sort'

const row = (id: string, title: string, extra: Partial<ShelfRow> = {}): ShelfRow => ({
  id,
  title,
  author: null,
  courseId: 'c1',
  type: 'pdf',
  tags: [],
  addedAt: 1,
  lastOpenedAt: null,
  progress: 0,
  ...extra,
})

const five = [
  row('a', 'ب', { addedAt: 5 }),
  row('b', 'أ', { addedAt: 3 }),
  row('c', 'a', { addedAt: 1 }),
  row('d', 'B', { addedAt: 2 }),
  row('e', 'ا', { addedAt: 4 }),
]

describe('shelf sort (SHL-002, SHL-008)', () => {
  it('sort_title_mixed_scripts', () => {
    const ids = sortShelf(five, 'title', 'asc').map((r) => r.id)
    expect(ids.slice(0, 3)).toEqual(['b', 'e', 'a'])
    expect(ids.slice(3)).toEqual(['c', 'd'])
  })

  it('sort_last_opened_never_last', () => {
    const rows = [
      row('newest', 'Z', { lastOpenedAt: 200 }),
      row('never1', 'ب', { lastOpenedAt: null }),
      row('oldest', 'A', { lastOpenedAt: 100 }),
      row('never2', 'ا', { lastOpenedAt: null }),
    ]
    expect(sortShelf(rows, 'lastOpened', 'desc').map((r) => r.id)).toEqual([
      'newest',
      'oldest',
      'never2',
      'never1',
    ])
  })

  it('sort_added_stable_by_id', () => {
    const rows = [
      row('c', 'x', { addedAt: 5 }),
      row('a', 'y', { addedAt: 5 }),
      row('b', 'z', { addedAt: 1 }),
    ]
    expect(sortShelf(rows, 'added', 'asc').map((r) => r.id)).toEqual(['b', 'a', 'c'])
  })

  it('combines filters and keeps the ones it does not touch', () => {
    const rows = [
      row('1', 'x', { courseId: 'c1', type: 'pdf', tags: ['t'] }),
      row('2', 'y', { courseId: 'c2', type: 'pdf', tags: ['t'] }),
      row('3', 'z', { courseId: 'c1', type: 'epub', tags: ['t'] }),
    ]
    expect(filterShelf(rows, { courseId: 'c1', type: 'pdf' }).map((r) => r.id)).toEqual(['1'])
    expect(filterShelf(rows, {}).map((r) => r.id)).toEqual(['1', '2', '3'])
  })

  it('counts per course, including the documents with no course', () => {
    const rows = [row('1', 'x'), row('2', 'y'), row('3', 'z', { courseId: null })]
    expect(filterCounts(rows)).toEqual({ c1: 2, none: 1 })
  })

  it('restores a saved sort and falls back on an unknown one instead of throwing', () => {
    expect(restorePrefs({ sort: 'added', dir: 'desc' })).toEqual({
      sort: 'added',
      dir: 'desc',
      filter: {},
    })
    expect(restorePrefs({ sort: 'nonsense' as never }).sort).toBe('title')
    expect(restorePrefs(null).sort).toBe('title')
  })
})
