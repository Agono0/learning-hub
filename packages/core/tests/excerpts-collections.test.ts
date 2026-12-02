import { describe, expect, it } from 'vitest'
import {
  addToCollection,
  collectionCounts,
  collectionText,
  deleteCollection,
  moveInCollection,
  renameCollection,
} from '../src/excerpts/collections'
import type { Collection } from '../src/excerpts/collections'

const empty: Collection[] = [
  { id: 'c1', name: 'Ethics', order: [] },
  { id: 'c2', name: 'Method', order: [] },
]

describe('collections (QTA-002)', () => {
  it('puts one quote in two collections', () => {
    let list = addToCollection(empty, 'c1', 'e1')
    list = addToCollection(list, 'c2', 'e1')
    expect(list.map((c) => c.order)).toEqual([['e1'], ['e1']])
  })

  it('does not add the same quote twice', () => {
    const once = addToCollection(empty, 'c1', 'e1')
    expect(addToCollection(once, 'c1', 'e1')[0]!.order).toEqual(['e1'])
  })

  it('moves one entry and leaves the others in place', () => {
    const c: Collection = { id: 'c1', name: 'X', order: ['a', 'b', 'c'] }
    expect(moveInCollection(c, 'a', 2).order).toEqual(['b', 'c', 'a'])
    expect(moveInCollection(c, 'c', 0).order).toEqual(['c', 'a', 'b'])
  })

  it('clamps a move past either end instead of losing the entry', () => {
    const c: Collection = { id: 'c1', name: 'X', order: ['a', 'b'] }
    expect(moveInCollection(c, 'b', 99).order).toEqual(['a', 'b'])
    expect(moveInCollection(c, 'a', -5).order).toEqual(['a', 'b'])
  })

  it('keeps the old name when a rename is blank', () => {
    const c: Collection = { id: 'c1', name: 'Ethics', order: [] }
    expect(renameCollection(c, '   ').name).toBe('Ethics')
    expect(renameCollection(c, ' Ethics ').name).toBe('Ethics')
  })

  it('deletes the collection and keeps the quotes', () => {
    expect(deleteCollection(empty, 'c1').map((c) => c.id)).toEqual(['c2'])
  })

  it('counts entries per collection', () => {
    const list: Collection[] = [
      { id: 'c1', name: 'A', order: ['e1', 'e2'] },
      { id: 'c2', name: 'B', order: [] },
    ]
    expect(collectionCounts(list)).toEqual({ c1: 2, c2: 0 })
  })

  it('exports in the order the reader arranged', () => {
    const c: Collection = { id: 'c1', name: 'A', order: ['e2', 'e1'] }
    expect(collectionText(c, { e1: 'first', e2: 'second' })).toBe('second\n\nfirst')
  })
})
