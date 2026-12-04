/**
 * 615: the shred log learns to be checkable. The upgrade path is the point — a database that already
 * ran 315 and 509 has the table without these columns, and the migration must add them without
 * touching the rows it already holds. Those rows keep a null digest and read as unproven, never as
 * broken.
 */
import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { vaultShredLogMigration } from '../src/migrations/315-vault-shred-log'
import { vaultShredLogVaultMigration } from '../src/migrations/509-vault-shred-log-vault'
import { vaultShredProofChainMigration } from '../src/migrations/615-vault-shred-proof-chain'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

const cols = (raw: Database.Database) =>
  (raw.prepare('PRAGMA table_info("vault_shred_log")').all() as Array<{ name: string }>).map(
    (c) => c.name,
  )

it('adds the proof columns to a log that predates them, twice, without losing rows', () => {
  const raw = new Database(':memory:')
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  vaultShredLogMigration.up(ctx)
  vaultShredLogVaultMigration.up(ctx)
  raw.exec(
    "INSERT INTO vault_shred_log (scope, at, result, vault_id, vault_name) VALUES ('vault_reset', '2026-11-01T00:00:00Z', 'done', 'v1', 'Notes')",
  )
  expect(cols(raw)).not.toContain('digest')

  vaultShredProofChainMigration.up(ctx)
  vaultShredProofChainMigration.up(ctx)

  expect(cols(raw)).toEqual(expect.arrayContaining(['steps', 'digest', 'prev_digest']))
  expect(
    raw
      .prepare(
        'SELECT scope, vault_id, vault_name, steps, digest, prev_digest FROM vault_shred_log',
      )
      .get(),
  ).toEqual({
    scope: 'vault_reset',
    vault_id: 'v1',
    vault_name: 'Notes',
    steps: null,
    digest: null,
    prev_digest: null,
  })
})

it('does nothing on a database that never had a shred log', () => {
  const raw = new Database(':memory:')
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  expect(() => vaultShredProofChainMigration.up(ctx)).not.toThrow()
  expect(
    raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'vault_shred_log'`)
      .get(),
  ).toBeUndefined()
})

it('is registered after 509 and in order', () => {
  assertMigrationOrder(MIGRATIONS)
  expect(MIGRATIONS.some((m) => m.id === 615)).toBe(true)
  const ids = MIGRATIONS.map((m) => m.id)
  expect(ids.indexOf(615)).toBeGreaterThan(ids.indexOf(509))
})
