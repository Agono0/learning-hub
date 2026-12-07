/**
 * Pausing a deck until a day (spec 10.35).
 *
 * A pause writes nothing to a card: `decks.paused_until` is the whole state, which is why unpausing
 * restores exactly what was there. This file holds the three questions the queue and the forecast
 * ask - is this deck paused today, which decks are, and how big the pause is - and the day boundary,
 * which is exclusive: a deck paused until the 20th is due again on the 20th.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  findOrCreateDeck,
  initDb,
  pauseDeck,
  pauseSize,
  pausedDeckIds,
  pausedDecks,
  setDb,
  unpauseDeck,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-deckpause-')), 'a.db') })
  setDb(db)
})

describe('a deck that was never paused', () => {
  it('is not in the paused list and is not left out of the queue', () => {
    expect(pausedDecks('2026-12-10', db)).toEqual([])
    expect(pausedDeckIds('2026-12-10', db)).toEqual([])
    expect(pauseSize('2026-12-10', db)).toEqual({ decks: 0, cards: 0 })
  })

  it('answers null for a deck that does not exist', () => {
    expect(pauseDeck(9_999_999, '2026-12-20', db)).toBeNull()
    expect(unpauseDeck(9_999_999, db)).toBeNull()
  })
})

describe('pausing', () => {
  it('stores the day and reports the deck it paused', () => {
    const deck = findOrCreateDeck({ workspaceId: null }, 'Paused deck', { db })
    const row = pauseDeck(deck.id, '2026-12-20', db)
    expect(row).toEqual({ deckId: deck.id, name: 'Paused deck', pausedUntil: '2026-12-20' })
    expect(pausedDeckIds('2026-12-10', db)).toEqual([deck.id])
  })

  it('leaves the deck out of the queue until the day before it returns, and not on the day', () => {
    const [deck] = pausedDecks('2026-12-19', db)
    expect(deck?.pausedUntil).toBe('2026-12-20')
    // The return day itself is not a paused day: the pause is exclusive of it.
    expect(pausedDecks('2026-12-20', db)).toEqual([])
    expect(pausedDeckIds('2026-12-21', db)).toEqual([])
  })

  it('changes the day rather than adding a second pause', () => {
    const deck = findOrCreateDeck({ workspaceId: null }, 'Extended deck', { db })
    pauseDeck(deck.id, '2026-12-20', db)
    const moved = pauseDeck(deck.id, '2026-12-27', db)
    expect(moved?.pausedUntil).toBe('2026-12-27')
    expect(pausedDecks('2026-12-10', db).filter((d) => d.deckId === deck.id)).toHaveLength(1)
  })

  it('measures the decks it covers, and the cards those decks hold', () => {
    // Two decks are paused on the 10th by now; neither has a card in this database.
    expect(pauseSize('2026-12-10', db)).toEqual({ decks: 2, cards: 0 })
  })
})

describe('unpausing', () => {
  it('clears the pause and says which day it had been due back', () => {
    const deck = findOrCreateDeck({ workspaceId: null }, 'Unpaused deck', { db })
    pauseDeck(deck.id, '2026-12-24', db)
    const out = unpauseDeck(deck.id, db)
    expect(out).toEqual({
      deck: { deckId: deck.id, name: 'Unpaused deck', pausedUntil: '' },
      hadUntil: '2026-12-24',
    })
    expect(pausedDeckIds('2026-12-10', db)).not.toContain(deck.id)
  })

  it('answers a null previous day for a deck that was not paused', () => {
    const deck = findOrCreateDeck({ workspaceId: null }, 'Never paused deck', { db })
    expect(unpauseDeck(deck.id, db)?.hadUntil).toBeNull()
  })
})
