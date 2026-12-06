import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { queueIndexesMigration } from '../src/migrations/737-queue-indexes'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

const indexes = (raw: Database.Database, table: string): string[] =>
  (raw.prepare(`PRAGMA index_list(${table})`).all() as { name: string }[]).map((r) => r.name)

it('adds both indexes idempotently', () => {
  const raw = new Database(':memory:')
  raw.exec(`
    CREATE TABLE deck_settings_undos (id INTEGER PRIMARY KEY AUTOINCREMENT, deck_id INTEGER NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE workspace_page_links (source_page_id TEXT NOT NULL, source_block_id TEXT NOT NULL, occurrence INTEGER NOT NULL);
  `)
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  queueIndexesMigration.up(ctx)
  queueIndexesMigration.up(ctx)

  expect(indexes(raw, 'deck_settings_undos')).toContain('deck_settings_undos_deck_idx')
  expect(indexes(raw, 'workspace_page_links')).toContain('workspace_page_links_source_idx')
})

it('skips a table that is not there', () => {
  const raw = new Database(':memory:')
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  expect(() => queueIndexesMigration.up(ctx)).not.toThrow()
})

it('is registered in order at 737', () => {
  assertMigrationOrder(MIGRATIONS)
  expect(MIGRATIONS.some((m) => m.id === 737)).toBe(true)
  expect(queueIndexesMigration.name).toBe('queue-indexes')
})
