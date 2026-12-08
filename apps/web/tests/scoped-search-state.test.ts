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
    expect(searchKey('  a b  ', 'notes')).toBe(searchKey('a b', 'notes'))
    expect(searchKey('a', 'notes')).not.toBe(searchKey('a', 'cards'))
    // QRY-006: a scope asks for a group of kinds, 25 to a page; `All` keeps the capped overview.
    expect(searchRequest(' x ', 'notes', 25)).toEqual({
      q: 'x',
      scope: 'notes',
      limit: 25,
      offset: 25,
    })
    expect(searchRequest('x', 'all').limit).toBe(24)
    // The scope word comes from the translator, never from the English map beside it: an optional
    // translator here is what painted "All kinds overview" on an Arabic screen (#7659, #7743).
    const t = (key: string) => `t:${key}`
    expect(searchScopeLabel('all', t)).toBe('t:search.scope.all-kinds')
    expect(searchScopeLabel('notes', t)).toBe('t:search.scope.notes')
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
