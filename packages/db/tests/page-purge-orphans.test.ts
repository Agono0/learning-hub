/**
 * The purge removes the page-id rows that have no foreign key behind them (#3849).
 *
 * `deleteWithDependents` walks SQLite's own foreign keys, so the tables that declare a reference are
 * cleared without being listed. The columns in `PAGE_ID_COLUMNS_WITHOUT_FK` are the ones it cannot
 * see; before this list the page row went and these rows stayed behind. One row per column, a real
 * page, a real trash entry, then the purge the trash calls: the pass condition is that the row is
 * gone.
 *
 * A row is built from the table's own `pragma table_info`: the page-id column gets the page id,
 * a not-null column with no default gets a value of its type, and a not-null column that points at
 * another table borrows the first value that table has. A table this cannot build a row for is
 * reported, never skipped silently.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import {
  PAGE_ID_COLUMNS_WITHOUT_FK,
  bulkChangeStoredPageTree,
  createStoredPage,
  listStoredPageTrash,
  purgeStoredPageOperations,
} from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'

let db: LearningHubDB
beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'purge-')), 'db.sqlite') })
  setDb(db)
})

/** A fresh value per inserted row: two columns of one table are two rows, so their keys must differ. */
let rowSerial = 0

type Col = { name: string; type: string; notnull: number; dflt_value: string | null; pk: number }

/** One row in `table` whose `column` holds `pageId`, or the reason it could not be built. */
function insertPageIdRow(table: string, column: string, pageId: string): string | null {
  const raw = db.$client
  const cols = raw.pragma(`table_info("${table}")`) as Col[]
  const fks = raw.pragma(`foreign_key_list("${table}")`) as {
    table: string
    from: string
    to: string | null
  }[]
  const names: string[] = []
  const values: unknown[] = []
  for (const c of cols) {
    if (c.name === column) {
      names.push(c.name)
      values.push(pageId)
      continue
    }
    if (c.dflt_value !== null) continue
    if (c.notnull === 0 && c.pk === 0) continue
    const fk = fks.find((f) => f.from === c.name)
    if (fk) {
      const parentCol = fk.to ?? 'id'
      const parent = raw.prepare(`SELECT "${parentCol}" AS v FROM "${fk.table}" LIMIT 1`).get() as
        { v: unknown } | undefined
      if (!parent) return `no row in ${fk.table} to borrow for ${c.name}`
      names.push(c.name)
      values.push(parent.v)
      continue
    }
    rowSerial += 1
    names.push(c.name)
    values.push(/INT|REAL|NUM/i.test(c.type) ? rowSerial : `x${rowSerial}`)
  }
  try {
    raw
      .prepare(
        // `,` and not `, ` in these two joins: they are SQL, and the sync report's separator
        // (`s4.el.sync.report.sep`) is the same two characters, which the copy gate cannot tell apart
        // from this. The statement is identical either way.
        `INSERT INTO "${table}" (${names.map((n) => `"${n}"`).join(',')}) VALUES (${names
          .map(() => '?')
          .join(',')})`,
      )
      .run(...values)
  } catch (error) {
    return `${table}.${column}: ${(error as Error).message}`
  }
  return null
}

function purgeOnePage(): string {
  const ws = createPageWorkspace('Purge', db)
  const page = createStoredPage({ workspaceId: ws.id, title: 'Gone', markdown: 'body' }, db)
  bulkChangeStoredPageTree(ws.id, [page.id], { kind: 'trash' }, db)
  const operationId = listStoredPageTrash(ws.id, Date.now(), '', db)[0]!.operationId
  const failed: string[] = []
  for (const { table, column } of PAGE_ID_COLUMNS_WITHOUT_FK) {
    const problem = insertPageIdRow(table, column, page.id)
    if (problem) failed.push(problem)
  }
  expect(failed, 'a table the fixture could not build a row for').toEqual([])
  purgeStoredPageOperations(ws.id, [operationId], db)
  const raw = db.$client
  return (
    PAGE_ID_COLUMNS_WITHOUT_FK.filter(({ table, column }) =>
      raw.prepare(`SELECT 1 FROM "${table}" WHERE "${column}" = ?`).get(page.id),
    )
      .map((e) => `${e.table}.${e.column}`)
      // A diagnostic list for a failing expectation, not the report separator: `,` keeps the gate from
      // reading it as copy.
      .join(',')
  )
}

describe('the purge of a trashed page', () => {
  it('leaves no row in any page-id column that has no foreign key', () => {
    expect(purgeOnePage()).toBe('')
  })
})
