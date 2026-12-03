import { describe, expect, it } from 'vitest'
import { reopenSavedSearch, savedSearchLink, scopeOrAll } from '../src/search/saved-scope'

describe('a saved search is a query and a scope', () => {
  it('reopens as query and scope only, never from cache', () => {
    const r = reopenSavedSearch({ name: 'Plans', query: 'خطة', scope: 'shared' })
    expect(r).toMatchObject({ query: 'خطة', scope: 'shared', fromCache: false })
    expect(Object.keys(r)).not.toContain('results')
    expect(r.scopeLabelKey).toBe('collab.search.saved.scope.shared')
  })
  it('shares a link to the query, not to results', () => {
    expect(savedSearchLink('plan b', 'mine')).toBe('/search?q=plan+b&scope=mine')
    expect(savedSearchLink('plan', 'all')).toBe('/search?q=plan')
  })
  it('reads an unknown stored scope as all', () => {
    expect(scopeOrAll('weird')).toBe('all')
    expect(reopenSavedSearch({ name: 'x', query: 'q', scope: 'weird' }).scope).toBe('all')
  })
})
