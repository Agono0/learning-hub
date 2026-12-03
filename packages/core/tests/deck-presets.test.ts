/**
 * Deck presets and the reset's confirm list (spec 10.101 RSD-001): every differing value is named
 * with both sides, a matching deck has nothing to change, and a deck that follows a preset follows
 * the preset rather than a frozen copy.
 */
import { describe, expect, it } from 'vitest'
import { DEFAULT_DECK_OPTIONS, type DeckOptions } from '../src/deck-options/index'
import {
  DECK_SETTING_ORDER,
  diffAgainstPreset,
  effectiveOptions,
  resetDecision,
} from '../src/deck-options/preset'

const overridden: DeckOptions = {
  maxReviewsPerDay: 120,
  newCardsIgnoreReviewCap: true,
  maxIntervalDays: 365,
  newCardOrder: 'random',
  siblingHoldDays: 3,
  easyWeekdays: 0b0010100,
}

describe('diffAgainstPreset', () => {
  it('names every overridden value with both sides (RSD-001.2, RSD-001.8)', () => {
    const changes = diffAgainstPreset(overridden, DEFAULT_DECK_OPTIONS)
    expect(changes).toHaveLength(6)
    const byKey = Object.fromEntries(changes.map((change) => [change.key, change]))
    expect(byKey.maxReviewsPerDay).toEqual({ key: 'maxReviewsPerDay', current: 120, next: null })
    expect(byKey.newCardOrder).toEqual({ key: 'newCardOrder', current: 'random', next: 'added' })
    expect(byKey.easyWeekdays).toEqual({
      key: 'easyWeekdays',
      current: 0b0010100,
      next: 0,
    })
  })

  it('lists values in one fixed order so the sheet reads the same everywhere', () => {
    const keys = diffAgainstPreset(overridden, DEFAULT_DECK_OPTIONS).map((change) => change.key)
    expect(keys).toEqual(DECK_SETTING_ORDER.filter((key) => keys.includes(key)))
  })

  it('is empty for a deck already on the preset (RSD-001.6)', () => {
    expect(diffAgainstPreset(DEFAULT_DECK_OPTIONS, DEFAULT_DECK_OPTIONS)).toEqual([])
  })
})

describe('resetDecision', () => {
  it('says nothing is wrong when nothing differs', () => {
    expect(resetDecision(DEFAULT_DECK_OPTIONS, DEFAULT_DECK_OPTIONS)).toEqual({
      changesNothing: true,
      changes: [],
    })
  })

  it('names the changes when the deck has drifted', () => {
    const decision = resetDecision(overridden, DEFAULT_DECK_OPTIONS)
    expect(decision.changesNothing).toBe(false)
    expect(decision.changes).toHaveLength(6)
  })
})

describe('effectiveOptions', () => {
  it('follows the preset when the deck is attached, and the deck when detached', () => {
    const preset: DeckOptions = { ...DEFAULT_DECK_OPTIONS, maxReviewsPerDay: 40 }
    expect(effectiveOptions(overridden, preset).maxReviewsPerDay).toBe(40)
    expect(effectiveOptions(overridden, null).maxReviewsPerDay).toBe(120)
  })
})
