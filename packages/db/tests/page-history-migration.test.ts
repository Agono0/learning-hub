import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { blocksMigration } from '../src/migrations/056-blocks'
import { pagesWorkspacesMigration } from '../src/migrations/044-pages-workspaces'
import { pageHistoryMigration } from '../src/migrations/060-page-history'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

const columns = (raw: Database.Database, table: string) =>
  (raw.pragma(`table_info(${table})`) as { name: string }[]).map((c) => c.name)

it('adds both history tables idempotently and leaves existing pages and blocks untouched', () => {
  const raw = new Database(':memory:')
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  pagesWorkspacesMigration.up(ctx)
  blocksMigration.up(ctx)
  raw.exec(`
    INSERT INTO page_workspaces (id, name, created_at) VALUES ('w1', 'W', 1);
    INSERT INTO workspace_pages (id, workspace_id, kind, title, properties, position, locked, created_at, updated_at) VALUES ('p1', 'w1', 'page', 'Keep me', '{}', 'a', 0, 1, 1);
    INSERT INTO workspace_blocks (id, page_id, parent_id, type, props, text, position, created_at, updated_at, deleted_at) VALUES ('b1', 'p1', NULL, 'paragraph', '{}', '[]', 'a', 1, 1, NULL);
  `)
  const pagesBefore = raw.prepare('SELECT * FROM workspace_pages').all()
  const blocksBefore = raw.prepare('SELECT * FROM workspace_blocks').all()
  pageHistoryMigration.up(ctx)
  pageHistoryMigration.up(ctx)
  expect(ctx.hasTable('page_snapshots')).toBe(true)
  expect(ctx.hasTable('history_restores')).toBe(true)
  expect(columns(raw, 'page_snapshots')).toEqual([
    'id',
    'page_id',
    'version',
    'parent_version',
    'kind',
    'blocks_json',
    'removed_ids_json',
    'props_json',
    'content_hash',
    'checksum',
    'bytes',
    'author_id',
    'reason',
    'schema_version',
    'pinned',
    'name',
    'created_at',
  ])
  expect(columns(raw, 'history_restores')).toEqual([
    'id',
    'page_id',
    'from_version',
    'to_version',
    'scope_json',
    'actor_id',
    'created_at',
  ])
  const indexes = (
    raw.pragma('index_list(page_snapshots)') as { name: string; unique: number }[]
  ).map((i) => [i.name, i.unique])
  expect(indexes).toContainEqual(['page_snapshots_page_version_idx', 1])
  expect(indexes.map((i) => i[0])).toContain('page_snapshots_page_created_idx')
  expect(raw.prepare('SELECT * FROM workspace_pages').all()).toEqual(pagesBefore)
  expect(raw.prepare('SELECT * FROM workspace_blocks').all()).toEqual(blocksBefore)
  raw.close()
})

it('refuses a second snapshot with the same page and version', () => {
  const raw = new Database(':memory:')
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  pagesWorkspacesMigration.up(ctx)
  pageHistoryMigration.up(ctx)
  raw.pragma('foreign_keys = OFF')
  const insert = raw.prepare(
    "INSERT INTO page_snapshots (id, page_id, version, kind, blocks_json, props_json, content_hash, checksum, bytes, reason, created_at) VALUES (?, 'p', 1, 'full', '[]', '{}', 'h', 'c', 2, 'save', 1)",
  )
  insert.run('a')
  expect(() => insert.run('b')).toThrow(/UNIQUE/)
  raw.close()
})

it('is registered at its number and keeps the order check green', () => {
  // Later migrations (063 vault files) follow it; this one only has to stay registered at 60.
  expect(MIGRATIONS.find((m) => m.id === 60)).toBe(pageHistoryMigration)
  expect(pageHistoryMigration.id).toBe(60)
  expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  expect(new Set(MIGRATIONS.map((m) => m.id)).size).toBe(MIGRATIONS.length)
})
