import { describe, expect, it } from 'vitest'
import {
  INVALIDATION_TRIGGERS,
  QUERY_KEYS,
  invalidationRoot,
  inventsKeys,
  keysAreReadonly,
} from '../src/platform-query-keys'

describe('query key factory (PLAT-977)', () => {
  it('reproduces the literals the app already uses (rule 1, acceptance 1)', () => {
    expect(QUERY_KEYS.decks).toEqual(['decks'])
    expect(QUERY_KEYS.settings).toEqual(['settings'])
    expect(QUERY_KEYS.dashboard).toEqual(['dashboard'])
    expect(QUERY_KEYS.focus).toEqual(['focus'])
    expect(QUERY_KEYS.notes).toEqual(['notes'])
    expect(QUERY_KEYS.quests).toEqual(['quests'])
    expect(QUERY_KEYS.workload.all).toEqual(['workload'])
    expect(QUERY_KEYS.workload.forDeck(4)).toEqual(['workload', 4])
    expect(QUERY_KEYS.workload.forDeck()).toEqual(['workload', undefined])
    expect(QUERY_KEYS.workload.forecast(30, 'all')).toEqual(['workload', 30, 'all'])
  })

  it('invalidates the root key after a write (rule 4, acceptance 3)', () => {
    expect(invalidationRoot(QUERY_KEYS.decks)).toEqual(['decks'])
    expect(invalidationRoot(QUERY_KEYS.workload.forecast(7, 2))).toEqual(['workload'])
    expect(INVALIDATION_TRIGGERS.decks).toContain('deck')
  })

  it('models only keys that exist, as readonly tuples (rules 2-3)', () => {
    expect(keysAreReadonly()).toBe(true)
    expect(inventsKeys()).toBe(false)
    expect(Object.keys(INVALIDATION_TRIGGERS).sort()).toEqual(
      ['dashboard', 'decks', 'focus', 'notes', 'quests', 'settings', 'workload'].sort(),
    )
  })
})
