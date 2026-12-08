/**
 * 622: the epoch on the content itself (spec 27, ENC-294).
 *
 * 616 gave a wrap an epoch; nothing recorded which epoch a piece of content was written under, so
 * "a wrap from an older epoch cannot open it" had nothing to act on. These tests write content the way
 * the real writers do, through plain inserts and updates, and read the column back. They also pin the
 * two things a trigger has to get right: it stamps whichever path writes, and it does not overwrite an
 * epoch a writer states itself.
 */
import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { createMigrationContext } from '../src/migrations/runner'
import { vaultContentEpochMigration } from '../src/migrations/622-vault-content-epoch'
import type { RawSqliteHandle } from '../src/index'

/** The tables as they stand before 622, plus the epoch history the trigger reads. */
function preMigrationDb() {
  const raw = new Database(':memory:')
  raw.exec(`
    CREATE TABLE workspace_vault_epochs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workspace_id TEXT NOT NULL,
      epoch INTEGER NOT NULL,
      previous_epoch INTEGER,
      reason TEXT NOT NULL,
      actor_id TEXT NOT NULL,
      subject_id TEXT,
      at TEXT NOT NULL
    );
    CREATE TABLE workspace_pages (
      id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL,
      title TEXT NOT NULL
    );
    CREATE TABLE workspace_page_bodies (
      page_id TEXT PRIMARY KEY,
      blocks TEXT NOT NULL,
      legacy_content TEXT,
      updated_at INTEGER NOT NULL,
      blocks_migrated_at INTEGER
    );
    CREATE TABLE workspace_blocks (
      id TEXT NOT NULL,
      page_id TEXT NOT NULL,
      props TEXT NOT NULL,
      text TEXT NOT NULL,
      position TEXT NOT NULL,
      PRIMARY KEY (page_id, id)
    );
    CREATE TABLE workspace_canvases (
      id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL,
      title TEXT NOT NULL,
      doc TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE workspace_files (
      id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL,
      name TEXT NOT NULL,
      mime TEXT NOT NULL,
      bytes INTEGER NOT NULL,
      hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
  `)
  return raw
}

const bump = (raw: Database.Database, workspaceId: string, epoch: number) =>
  raw
    .prepare(
      `INSERT INTO workspace_vault_epochs (workspace_id, epoch, previous_epoch, reason, actor_id, at)
       VALUES (?, ?, ?, 'member_removed', 'owner', '2026-12-01T00:00:00Z')`,
    )
    .run(workspaceId, epoch, epoch - 1)

const page = (raw: Database.Database, id: string, workspaceId: string) =>
  raw
    .prepare(`INSERT INTO workspace_pages (id, workspace_id, title) VALUES (?, ?, 'Untitled')`)
    .run(id, workspaceId)

const epochOfBody = (raw: Database.Database, pageId: string) =>
  (
    raw.prepare(`SELECT vault_epoch FROM workspace_page_bodies WHERE page_id = ?`).get(pageId) as {
      vault_epoch: number
    }
  ).vault_epoch

const columns = (raw: Database.Database, table: string) =>
  (raw.prepare(`PRAGMA table_info("${table}")`).all() as { name: string }[]).map((c) => c.name)

const triggers = (raw: Database.Database) =>
  (
    raw.prepare(`SELECT name FROM sqlite_master WHERE type = 'trigger'`).all() as { name: string }[]
  ).map((t) => t.name)

it('adds the epoch column to the tables that hold sealed content, and nowhere else', () => {
  const raw = preMigrationDb()
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  vaultContentEpochMigration.up(ctx)

  for (const table of [
    'workspace_page_bodies',
    'workspace_blocks',
    'workspace_canvases',
    'workspace_files',
  ]) {
    expect(columns(raw, table)).toContain('vault_epoch')
  }
  // A blob is content-addressed and shared between workspaces, so a per-workspace epoch on it would
  // be a lie. `workspace_pages` holds metadata, not the sealed content.
  expect(columns(raw, 'workspace_pages')).not.toContain('vault_epoch')
})

it('creates the seven epoch triggers, each named for the table it guards', () => {
  const raw = preMigrationDb()
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  vaultContentEpochMigration.up(ctx)

  // The names are derived, not written by hand: the migration loops over a content-table list and
  // builds `${table}_vault_epoch_ins` and `${table}_vault_epoch_upd`. So they are asserted one by
  // one - a count would still read seven if a table left that list while another gained a trigger,
  // and the invariant would be gone with the test still green (#7990).
  expect(triggers(raw).sort()).toEqual(
    [
      'workspace_blocks_vault_epoch_ins',
      'workspace_blocks_vault_epoch_upd',
      'workspace_canvases_vault_epoch_ins',
      'workspace_canvases_vault_epoch_upd',
      'workspace_files_vault_epoch_ins',
      'workspace_page_bodies_vault_epoch_ins',
      'workspace_page_bodies_vault_epoch_upd',
    ].sort(),
  )
})

it('stamps a page body with the epoch in force when it is written, whichever path writes it', () => {
  const raw = preMigrationDb()
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  vaultContentEpochMigration.up(ctx)
  page(raw, 'p1', 'ws1')
  bump(raw, 'ws1', 2)

  raw
    .prepare(
      `INSERT INTO workspace_page_bodies (page_id, blocks, updated_at) VALUES ('p1', '[]', 1)`,
    )
    .run()
  expect(epochOfBody(raw, 'p1')).toBe(2)

  // A rewrite is new content: the epoch it carries moves with the epoch in force.
  bump(raw, 'ws1', 3)
  raw.prepare(`UPDATE workspace_page_bodies SET blocks = '[{"t":"x"}]' WHERE page_id = 'p1'`).run()
  expect(epochOfBody(raw, 'p1')).toBe(3)
})

it('stamps blocks, canvases and files too, and leaves an epoch a writer states itself', () => {
  const raw = preMigrationDb()
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  vaultContentEpochMigration.up(ctx)
  page(raw, 'p1', 'ws1')
  bump(raw, 'ws1', 2)

  raw
    .prepare(
      `INSERT INTO workspace_blocks (id, page_id, props, text, position) VALUES ('b1', 'p1', '{}', '[]', 'a')`,
    )
    .run()
  expect(
    (
      raw.prepare(`SELECT vault_epoch FROM workspace_blocks WHERE id = 'b1'`).get() as {
        vault_epoch: number
      }
    ).vault_epoch,
  ).toBe(2)

  raw
    .prepare(
      `INSERT INTO workspace_canvases (id, workspace_id, title, doc, created_at, updated_at)
       VALUES ('c1', 'ws1', 'Board', '{}', 1, 1)`,
    )
    .run()
  expect(
    (
      raw.prepare(`SELECT vault_epoch FROM workspace_canvases WHERE id = 'c1'`).get() as {
        vault_epoch: number
      }
    ).vault_epoch,
  ).toBe(2)

  raw
    .prepare(
      `INSERT INTO workspace_files (id, workspace_id, name, mime, bytes, hash, created_at)
       VALUES ('f1', 'ws1', 'a.pdf', 'application/pdf', 10, 'h1', 1)`,
    )
    .run()
  expect(
    (
      raw.prepare(`SELECT vault_epoch FROM workspace_files WHERE id = 'f1'`).get() as {
        vault_epoch: number
      }
    ).vault_epoch,
  ).toBe(2)

  // A restore or an import that knows which epoch its content belongs to keeps its own answer.
  raw
    .prepare(
      `INSERT INTO workspace_files (id, workspace_id, name, mime, bytes, hash, created_at, vault_epoch)
              VALUES ('f2', 'ws1', 'b.pdf', 'application/pdf', 10, 'h2', 1, 7)`,
    )
    .run()
  expect(
    (
      raw.prepare(`SELECT vault_epoch FROM workspace_files WHERE id = 'f2'`).get() as {
        vault_epoch: number
      }
    ).vault_epoch,
  ).toBe(7)
})

it('runs twice without touching the rows it already stamped', () => {
  const raw = preMigrationDb()
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  vaultContentEpochMigration.up(ctx)
  page(raw, 'p1', 'ws1')
  bump(raw, 'ws1', 2)
  raw
    .prepare(
      `INSERT INTO workspace_page_bodies (page_id, blocks, updated_at) VALUES ('p1', '[]', 1)`,
    )
    .run()

  vaultContentEpochMigration.up(ctx)

  expect(epochOfBody(raw, 'p1')).toBe(2)
  // One insert trigger and one rewrite trigger per content table, created once.
  expect(triggers(raw).filter((name) => name.endsWith('_vault_epoch_ins'))).toHaveLength(4)
  expect(triggers(raw).filter((name) => name.endsWith('_vault_epoch_upd'))).toHaveLength(3)
})
