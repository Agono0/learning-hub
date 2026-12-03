/**
 * 509: the shred log learns which vault it destroyed. The upgrade path is the point — a database
 * that already ran 315 has the table without the columns, and the migration must add them without
 * touching the rows it already holds.
 */
import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { vaultShredLogMigration } from '../src/migrations/315-vault-shred-log'
import { vaultShredLogVaultMigration } from '../src/migrations/509-vault-shred-log-vault'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

const cols = (raw: Database.Database) =>
  (raw.prepare('PRAGMA table_info("vault_shred_log")').all() as Array<{ name: string }>).map(
    (c) => c.name,
  )

it('adds the vault columns to a log that predates them, twice, without losing rows', () => {
  const raw = new Database(':memory:')
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  vaultShredLogMigration.up(ctx)
  raw.exec(
    "INSERT INTO vault_shred_log (scope, at, result) VALUES ('vault_reset', '2026-11-01T00:00:00Z', 'done')",
  )
  expect(cols(raw)).not.toContain('vault_id')

  vaultShredLogVaultMigration.up(ctx)
  vaultShredLogVaultMigration.up(ctx)

  expect(cols(raw)).toContain('vault_id')
  expect(cols(raw)).toContain('vault_name')
  expect(raw.prepare('SELECT scope, vault_id, vault_name FROM vault_shred_log').get()).toEqual({
    scope: 'vault_reset',
    vault_id: null,
    vault_name: null,
  })
})

it('is registered after 315 and in order', () => {
  assertMigrationOrder(MIGRATIONS)
  expect(MIGRATIONS.some((m) => m.id === 509)).toBe(true)
  const ids = MIGRATIONS.map((m) => m.id)
  expect(ids.indexOf(509)).toBeGreaterThan(ids.indexOf(315))
})
