/**
 * Every page-id column is accounted for (#3849).
 *
 * The purge follows SQLite's foreign keys, so a table that references `workspace_pages` is cleared
 * without anyone listing it. The columns that carry a page id with no foreign key are the ones that
 * used to survive the page, and they are listed by hand in `PAGE_ID_COLUMNS_WITHOUT_FK`. A hand list
 * rots the moment a table is added, so this test fails on any page-id column that is neither
 * foreign-keyed, in the purge list, nor in `PAGE_ID_COLUMNS_UNDECIDED` - and the second test fails
 * when a list names a column that no longer exists.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import {
  PAGE_ID_COLUMNS_INK,
  PAGE_ID_COLUMNS_UNDECIDED,
  PAGE_ID_COLUMNS_WITHOUT_FK,
} from '../src/repos/pages'

let db: LearningHubDB
beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'pid-')), 'db.sqlite') })
  setDb(db)
})

const isPageIdColumn = (name: string) => /(^|_)page_id$/.test(name) || name === 'page_key'

/** Every column in the schema whose name says it holds a page id, and whether a foreign key backs it. */
function pageIdColumns(): { table: string; column: string; fk: boolean }[] {
  const raw = db.$client
  const tables = raw
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all() as { name: string }[]
  const out: { table: string; column: string; fk: boolean }[] = []
  for (const { name } of tables) {
    const cols = raw.pragma(`table_info("${name}")`) as { name: string }[]
    const fks = raw.pragma(`foreign_key_list("${name}")`) as { table: string; from: string }[]
    const keyed = new Set(fks.filter((f) => f.table === 'workspace_pages').map((f) => f.from))
    for (const c of cols) {
      if (isPageIdColumn(c.name)) out.push({ table: name, column: c.name, fk: keyed.has(c.name) })
    }
  }
  return out
}

const named = (e: { table: string; column: string }) => `${e.table}.${e.column}`

describe('page-id columns in the schema', () => {
  it('is foreign-keyed, in the purge list, or named as undecided', () => {
    const accounted = new Set(
      [...PAGE_ID_COLUMNS_WITHOUT_FK, ...PAGE_ID_COLUMNS_INK, ...PAGE_ID_COLUMNS_UNDECIDED].map(
        named,
      ),
    )
    const unaccounted = pageIdColumns()
      .filter((c) => !c.fk && !accounted.has(named(c)))
      .map(named)
      .sort()
    expect(unaccounted, 'a page-id column with no foreign key and no entry in either list').toEqual(
      [],
    )
  })

  it('lists no column that has gone', () => {
    const present = new Set(pageIdColumns().map(named))
    const gone = [
      ...PAGE_ID_COLUMNS_WITHOUT_FK,
      ...PAGE_ID_COLUMNS_INK,
      ...PAGE_ID_COLUMNS_UNDECIDED,
    ]
      .map(named)
      .filter((k) => !present.has(k))
      .sort()
    expect(gone, 'a list names a column the schema no longer has').toEqual([])
  })

  it('keeps the two lists apart', () => {
    const purge = new Set(PAGE_ID_COLUMNS_WITHOUT_FK.map(named))
    expect(PAGE_ID_COLUMNS_UNDECIDED.map(named).filter((k) => purge.has(k))).toEqual([])
  })
})
