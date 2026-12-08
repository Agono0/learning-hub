/**
 * Migration 764: a commute POST can carry an id, and a second row with the same id is refused by
 * the database (#2953, defect 4). Rows from before the column keep NULL and are untouched.
 */
import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { commuteRequestIdMigration } from '../src/migrations/764-commute-request-id'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

const OLD_TABLE = `
  CREATE TABLE circadian_audio_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    session_mode TEXT NOT NULL,
    cards_reviewed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
  INSERT INTO circadian_audio_sessions (session_mode, cards_reviewed, created_at)
    VALUES ('commute', 3, 'a'), ('commute', 2, 'b');
`

const run = (raw: Database.Database) =>
  commuteRequestIdMigration.up(createMigrationContext(raw as unknown as RawSqliteHandle))

it('is registered in order at 764', () => {
  expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  expect(MIGRATIONS.some((m) => m.id === 764 && m.name === 'commute-request-id')).toBe(true)
})

it('adds the column, leaves old rows NULL, and refuses a repeated id', () => {
  const raw = new Database(':memory:')
  raw.exec(OLD_TABLE)
  run(raw)
  const rows = raw.prepare('SELECT request_id FROM circadian_audio_sessions').all()
  expect(rows).toEqual([{ request_id: null }, { request_id: null }])
  const add = raw.prepare(
    "INSERT INTO circadian_audio_sessions (session_mode, created_at, request_id) VALUES ('commute', 'c', ?)",
  )
  add.run('req-1')
  expect(() => add.run('req-1')).toThrow(/UNIQUE/)
  // Rows with no id never collide with each other.
  raw.exec(
    "INSERT INTO circadian_audio_sessions (session_mode, created_at) VALUES ('commute', 'd')",
  )
  raw.exec(
    "INSERT INTO circadian_audio_sessions (session_mode, created_at) VALUES ('commute', 'e')",
  )
})

it('is idempotent', () => {
  const raw = new Database(':memory:')
  raw.exec(OLD_TABLE)
  run(raw)
  expect(() => run(raw)).not.toThrow()
})
