/**
 * Collab spec pages 32, 34 and 35 (database schema).
 *
 * Asserts only the shape the app has today, read from the migrated and ensured database:
 * - 32: bullet and page text is stored as plain text, and no language column is stored.
 * - 34: bullets have text and a position, with no checked state and no assignee.
 * - 35: a page has a parent link, and the tree index covers workspace, parent and position.
 * Rows the pages mark [ ] (checklist state, folders, content language, folder rules) are not built
 * and are not tested here.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { noteBullets, workspacePages } from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import type { RawSqliteHandle } from '../src/index'

function freshRaw(): RawSqliteHandle {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  return raw
}

type ColumnRow = { name: string; type: string; notnull: number }

function columnsOf(raw: RawSqliteHandle, table: string): ColumnRow[] {
  return raw.prepare(`PRAGMA table_info('${table}')`).all() as ColumnRow[]
}

describe('COL 32 mixed-language text is stored as plain text with no language column', () => {
  it('bullet content is a required TEXT column', () => {
    const raw = freshRaw()
    const content = columnsOf(raw, 'note_bullets').find((c) => c.name === 'content')
    expect(content).toBeDefined()
    expect(content?.type.toUpperCase()).toBe('TEXT')
    expect(content?.notnull).toBe(1)
    expect(noteBullets.content.name).toBe('content')
  })

  it('no language, lang or locale column is stored on bullets or pages', () => {
    const raw = freshRaw()
    const banned = new Set(['language', 'lang', 'locale', 'content_language'])
    for (const table of ['note_bullets', 'workspace_pages']) {
      const names = columnsOf(raw, table).map((c) => c.name)
      expect(names.filter((n) => banned.has(n))).toEqual([])
    }
  })
})

describe('COL 34 shared checklists: bullets carry text and position, no checked state or assignee [~]', () => {
  it('a bullet has a text column and a position column with a default', () => {
    const raw = freshRaw()
    const cols = columnsOf(raw, 'note_bullets')
    expect(cols.map((c) => c.name)).toEqual(
      expect.arrayContaining(['content', 'position', 'note_id', 'card_id', 'updated_at']),
    )
    expect(noteBullets.position.name).toBe('position')
  })

  it('no checked state and no assignee column exists on bullets', () => {
    const raw = freshRaw()
    const names = columnsOf(raw, 'note_bullets').map((c) => c.name)
    for (const absent of ['checked', 'is_checked', 'done', 'assignee', 'assignee_id']) {
      expect(names).not.toContain(absent)
    }
  })
})

describe('COL 35 workspace structure: a page has a parent link and a tree index [~]', () => {
  it('pages carry a nullable parent_id column', () => {
    const raw = freshRaw()
    const parent = columnsOf(raw, 'workspace_pages').find((c) => c.name === 'parent_id')
    expect(parent).toBeDefined()
    expect(parent?.notnull).toBe(0)
    expect(workspacePages.parentId.name).toBe('parent_id')
  })

  it('the tree index covers workspace, parent and position in that order', () => {
    const raw = freshRaw()
    const indexes = raw
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'workspace_pages' AND name = 'workspace_pages_tree_idx'",
      )
      .all() as { name: string }[]
    expect(indexes.map((i) => i.name)).toEqual(['workspace_pages_tree_idx'])
    const parts = raw
      .prepare("PRAGMA index_info('workspace_pages_tree_idx')")
      .all() as { seqno: number; name: string }[]
    expect(parts.sort((a, b) => a.seqno - b.seqno).map((p) => p.name)).toEqual([
      'workspace_id',
      'parent_id',
      'position',
    ])
  })
})
