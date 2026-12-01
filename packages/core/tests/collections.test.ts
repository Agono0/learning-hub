import { describe, expect, it } from 'vitest'
import {
  COLLECTION_ITEM_MAX,
  addToCollection,
  applyCollectionOrder,
  collectionNameKey,
  moveInCollection,
  normalizeCollectionInput,
  viewCollection,
  type CollectionPageFact,
} from '../src/knowledge/collections'

describe('collection fields', () => {
  it('trims and refuses an empty or over-long name', () => {
    expect(normalizeCollectionInput({ name: '  My   list ' })).toEqual({
      ok: true,
      value: { name: 'My list', icon: null, description: '' },
    })
    expect(normalizeCollectionInput({ name: '   ' })).toEqual({ ok: false, problem: 'name-empty' })
    expect(normalizeCollectionInput({ name: 'a'.repeat(81) })).toEqual({
      ok: false,
      problem: 'name-too-long',
    })
    expect(normalizeCollectionInput({ name: 'a'.repeat(80) }).ok).toBe(true)
  })
  it('caps the description at 300 characters and keeps an Arabic name whole', () => {
    expect(normalizeCollectionInput({ name: 'x', description: 'd'.repeat(301) })).toEqual({
      ok: false,
      problem: 'description-too-long',
    })
    const r = normalizeCollectionInput({ name: 'قائمة القراءة' })
    expect(r.ok && r.value.name).toBe('قائمة القراءة')
  })
  it('compares names by a folded key', () => {
    expect(collectionNameKey('  Reading   List ')).toBe(collectionNameKey('reading list'))
  })
})

describe('collection order', () => {
  it('adds at the end and leaves a present page where it is', () => {
    expect(addToCollection(['a', 'b'], 'c')).toEqual({
      order: ['a', 'b', 'c'],
      added: true,
      full: false,
    })
    expect(addToCollection(['a', 'b'], 'a')).toEqual({
      order: ['a', 'b'],
      added: false,
      full: false,
    })
  })
  it('stops at 2000 pages', () => {
    const full = Array.from({ length: COLLECTION_ITEM_MAX }, (_, i) => `p${i}`)
    expect(addToCollection(full, 'new')).toMatchObject({ added: false, full: true })
  })
  it('moves one page and clamps the index', () => {
    expect(moveInCollection(['a', 'b', 'c'], 'c', 0)).toEqual(['c', 'a', 'b'])
    expect(moveInCollection(['a', 'b', 'c'], 'a', 99)).toEqual(['b', 'c', 'a'])
    expect(moveInCollection(['a', 'b'], 'zzz', 0)).toBeNull()
  })
  it('accepts only a permutation as a new order', () => {
    expect(applyCollectionOrder(['a', 'b'], ['b', 'a'])).toEqual(['b', 'a'])
    expect(applyCollectionOrder(['a', 'b'], ['a', 'a'])).toBeNull()
    expect(applyCollectionOrder(['a', 'b'], ['a'])).toBeNull()
    expect(applyCollectionOrder(['a', 'b'], ['a', 'x'])).toBeNull()
  })
})

describe('collection view', () => {
  const fact = (
    id: string,
    over: Partial<CollectionPageFact> = {},
  ): [string, CollectionPageFact] => [
    id,
    { id, title: `T-${id}`, trashed: false, readable: true, ...over },
  ]
  it('hides unreadable pages without their titles, dims trashed ones and lists purged ones', () => {
    const facts = new Map([
      fact('a'),
      fact('b', { readable: false }),
      fact('c', { trashed: true }),
      fact('e'),
    ])
    const view = viewCollection(['a', 'b', 'c', 'gone', 'e'], facts)
    expect(view.hiddenCount).toBe(1)
    expect(view.removed).toEqual(['gone'])
    expect(view.rows.map((r) => [r.pageId, r.position, r.trashed])).toEqual([
      ['a', 0, false],
      ['c', 2, true],
      ['e', 4, false],
    ])
    expect(JSON.stringify(view)).not.toContain('T-b')
  })
})
