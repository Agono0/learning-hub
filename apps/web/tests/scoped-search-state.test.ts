import { describe, expect, it } from 'vitest'
import {
  beginSearch,
  finishSearch,
  failSearch,
  canLoadMore,
  searchKey,
  searchRequest,
  searchScopeLabel,
} from '../src/lib/scoped-search'
const response = {
  ok: true,
  mode: 'fts5' as const,
  hits: [{ kind: 'note', id: 1, title: 'First', snippet: 'x', href: '/notes' }],
  hasMore: true,
  nextOffset: 24,
}
describe('query-scoped result state', () => {
  it('normalizes keys and keeps query/scope separate without serializing SQL', () => {
    expect(searchKey('  a b  ', 'note')).toBe(searchKey('a b', 'note'))
    expect(searchKey('a', 'note')).not.toBe(searchKey('a', 'card'))
    expect(searchRequest(' x ', 'quote', 24)).toEqual({
      q: 'x',
      kind: 'quote',
      limit: 24,
      offset: 24,
    })
    expect(searchScopeLabel('all')).toContain('overview')
    expect(searchScopeLabel('quote')).toBe('Quotes')
  })
  it('clears data on a fresh scope and rejects late responses/errors', () => {
    const old = finishSearch(beginSearch('old'), 'old', response, 0)
    const next = beginSearch('new', old)
    expect(next.data).toBeUndefined()
    expect(next.loading).toBe(true)
    expect(finishSearch(next, 'old', response, 0)).toBe(next)
    expect(failSearch(next, 'old', 'bad')).toBe(next)
    expect(failSearch(next, 'new', 'bad').error).toBe('bad')
  })
  it('deduplicates appends and stops at the actual last page', () => {
    const first = finishSearch(beginSearch('q'), 'q', response, 0)
    expect(canLoadMore(first)).toBe(true)
    const waiting = beginSearch('q', first, true)
    expect(canLoadMore(waiting)).toBe(false)
    const last = finishSearch(
      waiting,
      'q',
      {
        ...response,
        hits: [...response.hits, { ...response.hits[0]!, id: 2 }],
        hasMore: false,
        nextOffset: null,
      },
      24,
    )
    expect(last.data?.hits.map((hit) => hit.id)).toEqual([1, 2])
    expect(canLoadMore(last)).toBe(false)
    expect(finishSearch(last, 'q', response, 0)).toBe(last)
  })
  it('never enables a backwards, missing, unbounded or malformed continuation', () => {
    const state = finishSearch(beginSearch('q'), 'q', response, 0)
    for (const nextOffset of [null, undefined, 0, -1, 5001, NaN])
      expect(canLoadMore({ ...state, data: { ...response, nextOffset } })).toBe(false)
    expect(beginSearch('other', state, true).data).toBeUndefined()
  })
})
