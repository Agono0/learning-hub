/**
 * 616: the epoch and the wraps. Both tables are created only when missing, so a database that already
 * ran this migration is not rewritten, and a removal can then bump an epoch and delete a wrap inside
 * one transaction.
 */
import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { workspaceVaultEpochMigration } from '../src/migrations/616-workspace-vault-epoch'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

const tables = (raw: Database.Database) =>
  (
    raw.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`).all() as Array<{
      name: string
    }>
  ).map((row) => row.name)

it('creates both tables, twice, and keeps the rows it already holds', () => {
  const raw = new Database(':memory:')
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  workspaceVaultEpochMigration.up(ctx)
  raw.exec(
    `INSERT INTO workspace_vault_epochs (workspace_id, epoch, previous_epoch, reason, actor_id, at)
     VALUES ('ws1', 2, 1, 'member_removed', 'owner', '2026-12-01T00:00:00Z')`,
  )
  raw.exec(
    `INSERT INTO workspace_key_wraps (id, workspace_id, custodian_id, device_id, epoch, wrapped, created_at)
     VALUES ('w1', 'ws1', 'm1', 'd1', 2, 'bytes', '2026-12-01T00:00:00Z')`,
  )

  workspaceVaultEpochMigration.up(ctx)

  expect(tables(raw)).toEqual(
    expect.arrayContaining(['workspace_vault_epochs', 'workspace_key_wraps']),
  )
  expect(raw.prepare('SELECT epoch, reason FROM workspace_vault_epochs').get()).toEqual({
    epoch: 2,
    reason: 'member_removed',
  })
  expect(raw.prepare('SELECT custodian_id, epoch FROM workspace_key_wraps').get()).toEqual({
    custodian_id: 'm1',
    epoch: 2,
  })
})

it('refuses two wraps for one person and device on the same epoch', () => {
  const raw = new Database(':memory:')
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  workspaceVaultEpochMigration.up(ctx)
  const insert = (id: string) =>
    raw.exec(
      `INSERT INTO workspace_key_wraps (id, workspace_id, custodian_id, device_id, epoch, wrapped, created_at)
       VALUES ('${id}', 'ws1', 'm1', 'd1', 1, 'bytes', '2026-12-01T00:00:00Z')`,
    )
  insert('w1')
  expect(() => insert('w2')).toThrow()
})

it('is registered after 615 and in order', () => {
  assertMigrationOrder(MIGRATIONS)
  expect(MIGRATIONS.some((m) => m.id === 616)).toBe(true)
  const ids = MIGRATIONS.map((m) => m.id)
  expect(ids.indexOf(616)).toBeGreaterThan(ids.indexOf(615))
})
