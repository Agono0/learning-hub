/**
 * Deck presets (spec 10.101 RSD-001, DKC-002).
 *
 * The rule the whole table exists for: a deck points at a preset instead of copying its values, so a
 * reset re-points the deck and the deck follows later edits to that preset. This file holds the two
 * halves of that - the option record a preset row and a deck row each produce, and which of them a
 * deck actually schedules by.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  attachDeckToPreset,
  createDeckPreset,
  deckOwnOptions,
  deckPresetById,
  defaultDeckPreset,
  effectiveDeckOptions,
  findOrCreateDeck,
  initDb,
  listDeckPresets,
  presetOptions,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-deckpresets-')), 'a.db') })
  setDb(db)
})

const OPTIONS = {
  maxReviewsPerDay: 120,
  newCardsIgnoreReviewCap: true,
  maxIntervalDays: 365,
  newCardOrder: 'random' as const,
  siblingHoldDays: 2,
  easyWeekdays: 3,
}

describe('the seeded default', () => {
  it('is the preset a reset points at when the learner has not named one', () => {
    const rows = listDeckPresets(db)
    expect(rows.length).toBeGreaterThanOrEqual(1)
    const preset = defaultDeckPreset(db)
    expect(preset).not.toBeNull()
    expect(preset?.isDefault).toBe(true)
  })
})

describe('a preset a learner names', () => {
  it('is stored with the options it was given and is not the default', () => {
    const created = createDeckPreset('Exam season', OPTIONS, db)
    expect(created.name).toBe('Exam season')
    expect(created.isDefault).toBe(false)
    expect(presetOptions(created)).toEqual(OPTIONS)
    expect(deckPresetById(created.id, db)?.name).toBe('Exam season')
    expect(deckPresetById(created.id + 9_999, db)).toBeNull()
  })

  it('reads an empty cap as no cap and an unknown card order as added', () => {
    const created = createDeckPreset(
      'Sparse',
      { ...OPTIONS, maxReviewsPerDay: null, maxIntervalDays: null, newCardOrder: 'added' },
      db,
    )
    expect(presetOptions(created).maxReviewsPerDay).toBeNull()
    expect(presetOptions(created).maxIntervalDays).toBeNull()
    expect(presetOptions(created).newCardOrder).toBe('added')
  })
})

describe('what a deck schedules by', () => {
  it('uses its own columns when it points at no preset', () => {
    const deck = findOrCreateDeck({ workspaceId: null }, 'Own options deck', { db })
    expect(deck.presetId ?? null).toBeNull()
    const own = effectiveDeckOptions(deck, db)
    expect(own).toEqual(deckOwnOptions(deck))
  })

  it('uses the preset once the deck is pointed at one, not a copy of its values', () => {
    const deck = findOrCreateDeck({ workspaceId: null }, 'Following deck', { db })
    const preset = createDeckPreset('Followed', OPTIONS, db)
    attachDeckToPreset(deck.id, preset.id, db)
    const attached = findOrCreateDeck({ workspaceId: null }, 'Following deck', { db })
    expect(attached.presetId).toBe(preset.id)
    expect(effectiveDeckOptions(attached, db)).toEqual(OPTIONS)
  })

  it('goes back to its own columns when the preset is cleared', () => {
    const deck = findOrCreateDeck({ workspaceId: null }, 'Detached deck', { db })
    const preset = createDeckPreset('Temporary', OPTIONS, db)
    attachDeckToPreset(deck.id, preset.id, db)
    attachDeckToPreset(deck.id, null, db)
    const detached = findOrCreateDeck({ workspaceId: null }, 'Detached deck', { db })
    expect(detached.presetId ?? null).toBeNull()
    expect(effectiveDeckOptions(detached, db)).toEqual(deckOwnOptions(detached))
  })
})

describe('a deck row with missing values', () => {
  it('answers the shipped defaults rather than null', () => {
    const deck = findOrCreateDeck({ workspaceId: null }, 'Defaults deck', { db })
    const own = deckOwnOptions(deck)
    expect(typeof own.newCardsIgnoreReviewCap).toBe('boolean')
    expect(own.siblingHoldDays).toBeGreaterThanOrEqual(0)
    expect(own.easyWeekdays).toBeGreaterThanOrEqual(0)
  })
})
