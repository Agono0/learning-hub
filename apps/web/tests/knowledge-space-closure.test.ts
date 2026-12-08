/**
 * What the studio's "learning one item from here" rows contain.
 *
 * The rows are the closure of the learner's state plus one item, so these assert the numbers a
 * learner would read rather than the shape of the computation: adding `i2` to a space where it
 * requires `i1` has to land on the state that holds both, not on a state that holds `i2` alone.
 */
import { describe, expect, it } from 'vitest'
import type { KnowledgeStructure } from '@learning-hub/core/knowledge-space'
import { baseStateCount, closureRows } from '../src/components/knowledge-space-closure'

const structure = {
  domainId: 'test-domain',
  title: 'Test domain',
  description: '',
  domainItems: [{ id: 'i1' }, { id: 'i2' }, { id: 'i3' }],
  states: [
    { stateId: '∅', itemIds: [], level: 0 },
    { stateId: 'i1', itemIds: ['i1'], level: 1 },
    { stateId: 'i1,i2', itemIds: ['i1', 'i2'], level: 2 },
  ],
  isKnowledgeSpace: true,
  isQuasiOrdinal: true,
  isWellGraded: true,
  learningPathsCount: 2,
} as unknown as KnowledgeStructure

describe('closureRows', () => {
  it('lands on the state that holds the item and everything it requires', () => {
    expect(closureRows(structure, '∅')).toEqual([
      { itemId: 'i1', stateId: 'i1', level: 1 },
      { itemId: 'i2', stateId: 'i1,i2', level: 2 },
      { itemId: 'i3', stateId: 'i1,i2', level: 2 },
    ])
  })

  it('drops the items the learner already holds', () => {
    expect(closureRows(structure, 'i1')).toEqual([
      { itemId: 'i2', stateId: 'i1,i2', level: 2 },
      { itemId: 'i3', stateId: 'i1,i2', level: 2 },
    ])
  })

  it('reads the empty state when there is no session yet', () => {
    expect(closureRows(structure, null)[0]).toEqual({ itemId: 'i1', stateId: 'i1', level: 1 })
  })

  it('caps the rows so the panel stays a panel', () => {
    expect(closureRows(structure, '∅', 2)).toHaveLength(2)
  })

  it('renders nothing without a structure', () => {
    expect(closureRows(null, '∅')).toEqual([])
    expect(closureRows(undefined, undefined)).toEqual([])
  })
})

describe('baseStateCount', () => {
  it('counts the states the space is built from, not every state', () => {
    expect(baseStateCount(structure)).toBe(2)
  })

  it('is zero without a structure', () => {
    expect(baseStateCount(null)).toBe(0)
  })
})
