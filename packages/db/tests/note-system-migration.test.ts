import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { pagesWorkspacesMigration } from '../src/migrations/044-pages-workspaces'
import { noteSystemMigration } from '../src/migrations/062-note-system'
import { createMigrationContext } from '../src/migrations/runner'
import { backupAll, type RawSqliteHandle } from '../src/index'

const columns = (raw: Database.Database, table: string) =>
  (raw.pragma(`table_info(${table})`) as { name: string }[]).map((c) => c.name)

it('adds the three note system tables idempotently without touching pages', () => {
  const raw = new Database(':memory:')
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  pagesWorkspacesMigration.up(ctx)
  raw.exec(`
    INSERT INTO page_workspaces (id, name, created_at) VALUES ('w1', 'W', 1);
    INSERT INTO workspace_pages (id, workspace_id, kind, title, properties, position, locked, created_at, updated_at) VALUES ('p1', 'w1', 'doc', 'Keep me', '{}', 'a', 0, 1, 1);
  `)
  const before = raw.prepare('SELECT * FROM workspace_pages').all()
  noteSystemMigration.up(ctx)
  noteSystemMigration.up(ctx)
  expect(columns(raw, 'note_tag_index')).toEqual([
    'page_id',
    'workspace_id',
    'tag',
    'label',
    'uses',
    'source',
  ])
  expect(columns(raw, 'note_property_defs')).toEqual([
    'workspace_id',
    'name_key',
    'name',
    'type',
    'created_at',
    'updated_at',
  ])
  expect(columns(raw, 'note_system_settings')).toEqual([
    'workspace_id',
    'week_start',
    'tags_indexed_at',
    'updated_at',
  ])
  expect(raw.prepare('SELECT * FROM workspace_pages').all()).toEqual(before)
  const idx = raw.pragma('index_list(note_tag_index)') as { name: string }[]
  expect(idx.some((i) => i.name === 'note_tag_index_workspace_tag_idx')).toBe(true)
})

it('is registered once, in order, as migration 62', () => {
  expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  expect(MIGRATIONS.filter((m) => m.id === 62)).toHaveLength(1)
  expect(MIGRATIONS.find((m) => m.id === 62)?.name).toBe('note-system')
})

it('keeps the new tables in local backups', () => {
  const raw = new Database(':memory:')
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  pagesWorkspacesMigration.up(ctx)
  noteSystemMigration.up(ctx)
  const tables = backupAll(raw as unknown as RawSqliteHandle).tables
  expect(tables.note_tag_index).toBeDefined()
  expect(tables.note_property_defs).toBeDefined()
  expect(tables.note_system_settings).toBeDefined()
})
