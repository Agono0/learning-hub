import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SORT,
  cursorOf,
  pageOf,
  parseSortParam,
  readSortPref,
  sortDocs,
  sortParam,
  sortPrefKey,
  titleKey,
  type SortableDoc,
} from '../src/reading/sort'

function doc(over: Partial<SortableDoc> & { id: string }): SortableDoc {
  return {
    title: `Doc ${over.id}`,
    addedAt: '2026-11-01T00:00:00.000Z',
    lastReadAt: null,
    percent: 0,
    finished: false,
    wordCount: 1000,
    ...over,
  }
}

const docs = [
  doc({ id: 'b', lastReadAt: '2026-11-20T10:00:00.000Z', percent: 40 }),
  doc({ id: 'a', lastReadAt: null, percent: 100, finished: true }),
  doc({ id: 'c', lastReadAt: '2026-11-25T10:00:00.000Z', percent: 10 }),
]

describe('sorting that stays put (SHE-005)', () => {
  it('two reads of the same shelf give the same order, with the id as the last word', () => {
    const choice = { key: 'added' as const, dir: 'asc' as const }
    const first = sortDocs(docs, choice).map((d) => d.id)
    const again = sortDocs([...docs].reverse(), choice).map((d) => d.id)
    expect(first).toEqual(again)
  })

  it('a missing last read date sorts after every date, in both directions', () => {
    const desc = sortDocs(docs, { key: 'lastRead', dir: 'desc' }).map((d) => d.id)
    const asc = sortDocs(docs, { key: 'lastRead', dir: 'asc' }).map((d) => d.id)
    expect(desc[desc.length - 1]).toBe('a')
    expect(asc[asc.length - 1]).toBe('a')
  })

  it('sorting by progress descending puts finished documents last', () => {
    const order = sortDocs(docs, { key: 'progress', dir: 'desc' }).map((d) => d.id)
    expect(order[order.length - 1]).toBe('a')
    expect(order[0]).toBe('b')
  })

  it('titles sort through the folded key, so Arabic lands in alphabet order', () => {
    const arabic = [
      doc({ id: '1', title: '\u0628\u0627\u0628' }),
      doc({ id: '2', title: '\u0623\u0644\u0641' }),
      doc({ id: '3', title: '\u062a\u0627\u0621' }),
    ]
    const order = sortDocs(arabic, { key: 'title', dir: 'asc' }).map((d) => d.id)
    expect(order).toEqual(['2', '1', '3'])
    expect(titleKey('  The   Title ')).toBe('the title')
  })

  it('the page is cut after the sort, so page one of a title sort is the first titles', () => {
    const many = Array.from({ length: 5 }, (_, i) => doc({ id: `d${i}`, title: `Title ${5 - i}` }))
    const first = pageOf(many, { key: 'title', dir: 'asc' }, { limit: 2 })
    expect(first.rows.map((d) => d.title)).toEqual(['Title 1', 'Title 2'])
    expect(first.nextCursor).not.toBeNull()
    const second = pageOf(
      many,
      { key: 'title', dir: 'asc' },
      { limit: 2, cursor: first.nextCursor },
    )
    expect(second.rows.map((d) => d.title)).toEqual(['Title 3', 'Title 4'])
    const third = pageOf(
      many,
      { key: 'title', dir: 'asc' },
      { limit: 2, cursor: second.nextCursor },
    )
    expect(third.rows.map((d) => d.title)).toEqual(['Title 5'])
    expect(third.nextCursor).toBeNull()
  })

  it('the cursor carries the sort value and the id', () => {
    const one = doc({ id: 'x', lastReadAt: '2026-11-20T10:00:00.000Z' })
    expect(cursorOf(one, { key: 'lastRead', dir: 'desc' })).toBe('2026-11-20T10:00:00.000Z|x')
  })

  it('the sort is stored per device and per view, and the address restores it', () => {
    expect(sortPrefKey('shelf')).toBe('shelf.sort.shelf')
    expect(readSortPref({}, 'shelf')).toEqual(DEFAULT_SORT)
    expect(readSortPref({ 'shelf.sort.shelf': 'sort=title&dir=asc' }, 'shelf')).toEqual({
      key: 'title',
      dir: 'asc',
    })
    expect(readSortPref({ 'shelf.sort.shelf': 'sort=nonsense' }, 'shelf')).toEqual(DEFAULT_SORT)
    expect(parseSortParam(sortParam({ key: 'size', dir: 'asc' }))).toEqual({
      key: 'size',
      dir: 'asc',
    })
    expect(parseSortParam('?sort=progress')).toEqual({ key: 'progress', dir: 'desc' })
    expect(parseSortParam('sort=priority')).toBeNull()
  })
})
