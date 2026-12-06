/**
 * The `sources` table exactly as it was on main before it had a `workspace_id` column.
 *
 * Captured on 2026-12-05 from a database built by `initDb` on main (last migration 715,
 * `sources` last touched by 514 `position_word`), before the workspace_id migration existed. Once that
 * migration runs, nobody can observe this shape again, so a migration test that starts from an
 * old install needs it frozen here: the DDL, the indexes, the dependants and two rows.
 *
 * This file does not read `schema.ts` for the old shape. It builds the old table from the literal
 * DDL below, so it keeps passing after the column is added. The last test compares the live
 * table to the fixture and ignores `workspace_id`, so it holds before and after the migration.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { getRawDb, initDb, setDb } from '../src/index'

/** `SELECT sql FROM sqlite_master WHERE name = 'sources'` on the captured database. */
export const SOURCES_DDL_BEFORE_WORKSPACE_ID = `CREATE TABLE \`sources\` (
  \`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  \`kind\` text NOT NULL,
  \`title\` text NOT NULL,
  \`url\` text,
  \`content\` text NOT NULL,
  \`priority\` real NOT NULL DEFAULT 50,
  \`position\` integer NOT NULL DEFAULT 0,
  \`position_word\` integer,
  \`status\` text NOT NULL DEFAULT 'queued',
  \`added_at\` text NOT NULL,
  \`last_read_at\` text
)`

export const SOURCES_INDEXES_BEFORE_WORKSPACE_ID = [
  'CREATE INDEX `sources_priority_idx` ON `sources` (`priority`)',
]

/** The full-text triggers on `sources` at capture. They need `fts_sources`, so they are text only here. */
export const SOURCES_FTS_TRIGGERS_AT_CAPTURE = [
  'fts_sources_ai',
  'fts_sources_au',
  'fts_sources_ad',
]

/** `PRAGMA table_info("sources")` at capture: name, type, notnull, dflt_value, pk. */
export const SOURCES_COLUMNS_BEFORE_WORKSPACE_ID = [
  { name: 'id', type: 'INTEGER', notnull: 1, dflt_value: null, pk: 1 },
  { name: 'kind', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
  { name: 'title', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
  { name: 'url', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
  { name: 'content', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
  { name: 'priority', type: 'REAL', notnull: 1, dflt_value: '50', pk: 0 },
  { name: 'position', type: 'INTEGER', notnull: 1, dflt_value: '0', pk: 0 },
  { name: 'position_word', type: 'INTEGER', notnull: 0, dflt_value: null, pk: 0 },
  { name: 'status', type: 'TEXT', notnull: 1, dflt_value: "'queued'", pk: 0 },
  { name: 'added_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
  { name: 'last_read_at', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
]

/** Tables that held a foreign key to `sources(id)` at capture. `sources` itself has no foreign key. */
export const SOURCES_DEPENDANTS_AT_CAPTURE = [
  'highlights',
  'sq3r_sessions',
  'reading_books',
  'reading_book_chapters',
  'reading_book_pages',
  'reading_positions',
]

/** Two representative rows: one never opened, one part-read with an exact word offset. */
export const SOURCES_ROWS_BEFORE_WORKSPACE_ID = [
  {
    id: 1,
    kind: 'text',
    title: 'Spaced repetition notes',
    url: null,
    content: 'Review a card just before you would forget it.',
    priority: 50,
    position: 0,
    position_word: null,
    status: 'queued',
    added_at: '2026-12-01T08:00:00.000Z',
    last_read_at: null,
  },
  {
    id: 2,
    kind: 'web',
    title: 'FSRS overview',
    url: 'https://example.com/fsrs',
    content: 'FSRS models memory with stability and difficulty.',
    priority: 72.5,
    position: 40,
    position_word: 1180,
    status: 'reading',
    added_at: '2026-12-02T09:30:00.000Z',
    last_read_at: '2026-12-04T21:15:00.000Z',
  },
]

function oldShapeDb() {
  const db = new Database(join(mkdtempSync(join(tmpdir(), 'src-old-')), 'old.sqlite'))
  db.exec(SOURCES_DDL_BEFORE_WORKSPACE_ID)
  for (const ddl of SOURCES_INDEXES_BEFORE_WORKSPACE_ID) db.exec(ddl)
  const insert = db.prepare(
    `INSERT INTO sources (id, kind, title, url, content, priority, position, position_word, status, added_at, last_read_at)
     VALUES (@id, @kind, @title, @url, @content, @priority, @position, @position_word, @status, @added_at, @last_read_at)`,
  )
  for (const row of SOURCES_ROWS_BEFORE_WORKSPACE_ID) insert.run(row)
  return db
}

describe('sources before workspace_id', () => {
  it('the fixture DDL builds the captured columns, and no workspace_id', () => {
    const db = oldShapeDb()
    const cols = db.prepare(`PRAGMA table_info("sources")`).all() as { name: string }[]
    expect(cols.map(({ name, ...rest }) => ({ name, ...rest }))).toEqual(
      SOURCES_COLUMNS_BEFORE_WORKSPACE_ID.map((c) => expect.objectContaining(c)),
    )
    expect(cols.some((c) => c.name === 'workspace_id')).toBe(false)
  })

  it('keeps the captured rows and the priority index', () => {
    const db = oldShapeDb()
    expect(db.prepare('SELECT * FROM sources ORDER BY id').all()).toEqual(
      SOURCES_ROWS_BEFORE_WORKSPACE_ID,
    )
    const idx = db.prepare(`PRAGMA index_list("sources")`).all() as { name: string }[]
    expect(idx.map((i) => i.name)).toEqual(['sources_priority_idx'])
    expect(db.prepare(`PRAGMA foreign_key_list("sources")`).all()).toEqual([])
  })

  it('a live install still has every captured column with the captured type and default', async () => {
    const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'src-live-')), 'db.sqlite') })
    setDb(db)
    const live = (
      getRawDb().prepare(`PRAGMA table_info("sources")`).all() as { name: string }[]
    ).filter((c) => c.name !== 'workspace_id')
    expect(live.map(({ name, ...rest }) => ({ name, ...rest }))).toEqual(
      SOURCES_COLUMNS_BEFORE_WORKSPACE_ID.map((c) => expect.objectContaining(c)),
    )
    const deps = getRawDb()
      .prepare(
        `SELECT m.name FROM sqlite_master m, pragma_foreign_key_list(m.name) f WHERE m.type='table' AND f."table"='sources'`,
      )
      .all() as { name: string }[]
    expect(deps.map((d) => d.name).sort()).toEqual([...SOURCES_DEPENDANTS_AT_CAPTURE].sort())
    expect(SOURCES_FTS_TRIGGERS_AT_CAPTURE).toHaveLength(3)
  })
})
