import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { quoteLanguageHiddenMigration } from '../src/migrations/118-quote-language-hidden'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

it('adds language and hidden idempotently and keeps existing quote rows', () => {
  const raw = new Database(':memory:')
  raw.exec(`CREATE TABLE quotes (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, author TEXT NOT NULL, context TEXT, tags TEXT NOT NULL DEFAULT '[]', is_user_added INTEGER NOT NULL DEFAULT 0, favorite INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
    INSERT INTO quotes (text, author, created_at) VALUES ('Keep going', 'Someone', 'x');`)
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  quoteLanguageHiddenMigration.up(ctx)
  quoteLanguageHiddenMigration.up(ctx)
  expect(raw.prepare('SELECT text, language, hidden FROM quotes').get()).toEqual({
    text: 'Keep going',
    language: 'en',
    hidden: 0,
  })
})

it('takes migration number 118 and keeps the list in order', () => {
  expect(quoteLanguageHiddenMigration.id).toBe(118)
  expect(MIGRATIONS).toContain(quoteLanguageHiddenMigration)
  expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
})
