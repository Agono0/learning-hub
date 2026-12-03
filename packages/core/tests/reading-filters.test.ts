import { describe, expect, it } from 'vitest'
import {
  EMPTY_FILTER,
  activeChips,
  applyFilter,
  clearAll,
  dropMissingTags,
  fromQuery,
  isEmptyFilter,
  matchesFilter,
  saveView,
  toQuery,
  viewCount,
  type FilterableDoc,
} from '../src/reading/filters'

const docs: FilterableDoc[] = [
  {
    id: '1',
    state: 'reading',
    collections: ['thesis'],
    format: 'pdf',
    tags: ['stats'],
    addedAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: '2',
    state: 'finished',
    collections: ['thesis', 'papers'],
    format: 'epub',
    tags: [],
    addedAt: '2026-11-20T00:00:00.000Z',
  },
  {
    id: '3',
    state: 'unread',
    collections: [],
    format: 'pdf',
    tags: ['stats', 'ml'],
    addedAt: '2026-09-01T00:00:00.000Z',
  },
]

describe('filters and saved views (SHE-004)', () => {
  it('an empty filter keeps everything', () => {
    expect(applyFilter(docs, EMPTY_FILTER)).toHaveLength(3)
    expect(isEmptyFilter(EMPTY_FILTER)).toBe(true)
  })

  it('filters combine with and across kinds and with or inside one', () => {
    expect(
      applyFilter(docs, { ...EMPTY_FILTER, states: ['reading', 'unread'] }).map((d) => d.id),
    ).toEqual(['1', '3'])
    expect(
      applyFilter(docs, { ...EMPTY_FILTER, states: ['reading', 'unread'], formats: ['pdf'] }).map(
        (d) => d.id,
      ),
    ).toEqual(['1', '3'])
    expect(applyFilter(docs, { ...EMPTY_FILTER, tags: ['ml'] }).map((d) => d.id)).toEqual(['3'])
    expect(
      applyFilter(docs, { ...EMPTY_FILTER, collections: ['papers'], states: ['reading'] }),
    ).toHaveLength(0)
    expect(matchesFilter(docs[0]!, { ...EMPTY_FILTER, from: '2026-10-01' })).toBe(true)
    expect(matchesFilter(docs[2]!, { ...EMPTY_FILTER, from: '2026-10-01' })).toBe(false)
  })

  it('each active filter is a chip with a word', () => {
    const chips = activeChips({
      states: ['reading'],
      collections: ['thesis'],
      formats: [],
      tags: [],
      from: null,
    })
    expect(chips).toEqual([
      { kind: 'state', value: 'reading', labelKey: 'l6.shelf.state.reading', label: 'reading' },
      { kind: 'collection', value: 'thesis', labelKey: null, label: 'thesis' },
    ])
    expect(isEmptyFilter({ ...EMPTY_FILTER, tags: ['x'] })).toBe(false)
  })

  it('the filter lives in the address and comes back the same', () => {
    const filter = {
      states: ['finished' as const, 'reading' as const],
      collections: ['thesis'],
      formats: ['pdf'],
      tags: [],
      from: '2026-10-01',
    }
    const query = toQuery(filter)
    expect(query).toBe('state=finished%2Creading&collection=thesis&format=pdf&from=2026-10-01')
    expect(fromQuery(query)).toEqual(filter)
    expect(fromQuery('')).toEqual(clearAll())
    expect(fromQuery('state=finished,bogus&from=yesterday').states).toEqual(['finished'])
    expect(fromQuery('from=yesterday').from).toBeNull()
  })

  it('a tag that no longer exists is dropped, and the caller is told', () => {
    const filter = { ...EMPTY_FILTER, tags: ['stats', 'gone'] }
    const { filter: next, dropped } = dropMissingTags(filter, ['stats'])
    expect(dropped).toEqual(['gone'])
    expect(next.tags).toEqual(['stats'])
    const untouched = dropMissingTags({ ...EMPTY_FILTER, tags: ['stats'] }, ['stats'])
    expect(untouched.dropped).toEqual([])
    expect(untouched.filter.tags).toEqual(['stats'])
  })

  it('a saved view stores the filter and the sort, and its count is computed now', () => {
    const view = {
      id: 'v1',
      name: '  Thesis PDFs ',
      filter: { ...EMPTY_FILTER, collections: ['thesis'], formats: ['pdf'] },
      sort: { key: 'title' as const, dir: 'asc' as const },
    }
    const saved = saveView([], view)
    expect(saved.ok).toBe(true)
    if (!saved.ok) return
    expect(saved.views[0]?.name).toBe('Thesis PDFs')
    expect(viewCount(saved.views[0]!, docs)).toBe(1)
    expect(saveView([], { ...view, name: '  ' })).toEqual({ ok: false, reason: 'empty-name' })
  })
})
