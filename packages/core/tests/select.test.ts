/**
 * @file packages/core/tests/select.test.ts
 * @description Selecting many rows at once (LDG-007).
 */

import { describe, expect, it } from 'vitest'
import { SELECT_CAP, planSelectAll, undoLabel, undoSelection } from '../src/large/select'

describe('planSelectAll', () => {
  it('selects the rows on screen without a warning', () => {
    expect(planSelectAll({ loaded: 20, matching: 5000, scope: 'loaded' })).toEqual({
      scope: 'loaded',
      count: 20,
      capped: false,
      needsWarning: false,
    })
  })

  it('warns before selecting every matching row, with the count', () => {
    expect(planSelectAll({ loaded: 20, matching: 900, scope: 'matching' })).toEqual({
      scope: 'matching',
      count: 900,
      capped: false,
      needsWarning: true,
    })
  })

  it('caps the wider scope and says it did', () => {
    expect(planSelectAll({ loaded: 20, matching: 50000, scope: 'matching' })).toEqual({
      scope: 'matching',
      count: SELECT_CAP,
      capped: true,
      needsWarning: true,
    })
  })

  it('does not warn when every matching row is already on screen', () => {
    expect(planSelectAll({ loaded: 20, matching: 20, scope: 'matching' }).needsWarning).toBe(false)
  })

  it('honours a caller cap', () => {
    expect(planSelectAll({ loaded: 20, matching: 100, scope: 'matching', cap: 50 }).count).toBe(50)
  })
})

describe('undoSelection', () => {
  it('restores the selection from before the action', () => {
    expect(undoSelection({ ids: ['a', 'b'] })).toEqual(['a', 'b'])
  })

  it('hands back a copy, so the snapshot cannot be mutated through it', () => {
    const snapshot = { ids: ['a'] }
    const restored = undoSelection(snapshot)
    restored.push('b')
    expect(snapshot.ids).toEqual(['a'])
  })

  it('says how many rows it restores', () => {
    expect(undoLabel({ ids: ['a', 'b', 'c'] })).toEqual({
      key: 'a16.large.undoSelection',
      params: { count: 3 },
    })
  })
})
