import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { pagesWorkspacesMigration } from '../src/migrations/044-pages-workspaces'
import { linkFragmentsMigration } from '../src/migrations/061-link-fragments'
import { createMigrationContext } from '../src/migrations/runner'
import type { RawSqliteHandle } from '../src/index'

it('adds the fragment and embed columns idempotently and keeps existing link rows', () => {
  const raw = new Database(':memory:')
  const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
  pagesWorkspacesMigration.up(ctx)
  raw.exec(`
    INSERT INTO page_workspaces (id, name, created_at) VALUES ('w1', 'W', 1);
    INSERT INTO workspace_pages (id, workspace_id, kind, title, properties, position, locked, created_at, updated_at) VALUES ('p1', 'w1', 'page', 'A', '{}', 'a', 0, 1, 1);
    INSERT INTO workspace_page_links (source_page_id, source_block_id, occurrence, target_page_id, target_block_id, kind, raw_target) VALUES ('p1', 'b1', 0, 'p1', NULL, 'page', 'A');
  `)
  linkFragmentsMigration.up(ctx)
  linkFragmentsMigration.up(ctx)
  const row = raw
    .prepare('SELECT target_heading, is_embed, raw_target FROM workspace_page_links')
    .get()
  expect(row).toEqual({ target_heading: null, is_embed: 0, raw_target: 'A' })
})

it('takes migration number 061 and keeps the list in order', () => {
  expect(linkFragmentsMigration.id).toBe(61)
  expect(MIGRATIONS.find((m) => m.id === 61)).toBe(linkFragmentsMigration)
  expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
})
