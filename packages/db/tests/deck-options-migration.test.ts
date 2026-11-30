import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { deckOptionsMigration } from '../src/migrations/094-deck-options'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

it('adds the deck option columns idempotently and keeps existing decks readable', () => {
  const raw = new Database(':memory:')
  raw.exec(
    "CREATE TABLE decks (id INTEGER PRIMARY KEY, name TEXT NOT NULL); INSERT INTO decks (name) VALUES ('Old')",
  )
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  deckOptionsMigration.up(ctx)
  deckOptionsMigration.up(ctx)
  const row = raw.prepare('SELECT * FROM decks').get() as Record<string, unknown>
  expect(row).toMatchObject({
    name: 'Old',
    max_reviews_per_day: null,
    new_cards_ignore_review_cap: 0,
    max_interval_days: null,
    new_card_order: 'added',
    sibling_hold_days: 1,
    easy_weekdays: 0,
  })
})

it('is registered in order inside the L6 block', () => {
  assertMigrationOrder(MIGRATIONS)
  expect(MIGRATIONS.some((m) => m.id === 94)).toBe(true)
  expect(deckOptionsMigration.id).toBeGreaterThanOrEqual(94)
  expect(deckOptionsMigration.id).toBeLessThanOrEqual(99)
})
