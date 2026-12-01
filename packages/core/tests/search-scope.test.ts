/**
 * What a shared search covers (spec 09 COL-120): the three scopes, one list labelled by source, the
 * trash toggle, and the stale-index line instead of a false "no results".
 */
import { describe, expect, it } from 'vitest'
import {
  SEARCH_SCOPES,
  TRASH_LABEL_KEY,
  emptyStateLine,
  filterByScope,
  labelScopes,
  parseScope,
  scopeOfSource,
  withTrashToggle,
} from '../src/search/scope'

const results = [
  { id: 'own', source: 'library' as const },
  { id: 'page', source: 'shared-page' as const },
  { id: 'comment', source: 'comment' as const },
  { id: 'file', source: 'attachment' as const },
  { id: 'trashed', source: 'shared-page' as const, trashed: true },
]

describe('the scope', () => {
  it('accepts the three scopes and refuses anything else', () => {
    expect(SEARCH_SCOPES).toEqual(['all', 'shared', 'mine'])
    expect(parseScope('all')).toBe('all')
    expect(parseScope('shared')).toBe('shared')
    expect(parseScope('mine')).toBe('mine')
    expect(parseScope(null)).toBe('all')
    expect(parseScope('')).toBe('all')
    expect(parseScope('everything')).toBeNull()
  })

  it('puts library rows in mine and every shared source in shared', () => {
    expect(scopeOfSource('library')).toBe('mine')
    expect(scopeOfSource('shared-page')).toBe('shared')
    expect(scopeOfSource('comment')).toBe('shared')
    expect(scopeOfSource('attachment')).toBe('shared')
  })

  it('keeps only the rows the scope covers', () => {
    expect(filterByScope(results, 'all')).toHaveLength(5)
    expect(filterByScope(results, 'mine').map((r) => r.id)).toEqual(['own'])
    expect(filterByScope(results, 'shared').map((r) => r.id)).toEqual([
      'page',
      'comment',
      'file',
      'trashed',
    ])
  })
})

describe('one list, labelled', () => {
  it('carries the scope on every row so the list can group them', () => {
    expect(labelScopes(results).map((r) => r.scope)).toEqual([
      'mine',
      'shared',
      'shared',
      'shared',
      'shared',
    ])
  })
})

describe('the trash toggle', () => {
  it('leaves trashed content out by default', () => {
    expect(withTrashToggle(results, { includeTrash: false }).map((r) => r.id)).not.toContain(
      'trashed',
    )
  })

  it('includes it when asked, labelled as trash', () => {
    const withTrash = withTrashToggle(results, { includeTrash: true })
    expect(withTrash.map((r) => r.id)).toContain('trashed')
    expect(withTrash.find((r) => r.id === 'trashed')).toMatchObject({ trashLabel: TRASH_LABEL_KEY })
    expect(withTrash.find((r) => r.id === 'page')).not.toHaveProperty('trashLabel')
  })
})

describe('an empty list', () => {
  it('says the index is stale rather than implying the content is gone', () => {
    expect(emptyStateLine({ resultCount: 3, indexStale: true })).toBe('results')
    expect(emptyStateLine({ resultCount: 0, indexStale: true })).toBe('index-stale')
    expect(emptyStateLine({ resultCount: 0, indexStale: false })).toBe('no-results')
  })
})
