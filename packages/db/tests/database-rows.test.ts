import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { initDb, type LearningHubDB, workspacePages, databaseValues } from '../src/index'
import { eq } from 'drizzle-orm'
import {
  createStoredDatabase,
  changeStoredProperty,
  getStoredDatabase,
} from '../src/repos/databases'
import {
  createStoredDatabaseRow,
  updateStoredDatabaseCell,
  deleteStoredDatabaseRow,
  queryStoredDatabase,
} from '../src/repos/database-rows'
import {
  getStoredPage,
  changeStoredPageTree,
  updateStoredPage,
  listStoredPages,
} from '../src/repos/pages'
import { createPageWorkspace } from '../src/repos/workspaces'
let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'dbrows-')), 'db.sqlite') })
})
it('keeps row title, page title and trash consistent while preserving values and content', () => {
  const w = createPageWorkspace('Rows', db)
  let d = createStoredDatabase({ workspaceId: w.id, title: 'Books' }, db)
  d = changeStoredProperty(d.id, w.id, { action: 'add', name: 'Done', type: 'checkbox' }, db)
  const row = createStoredDatabaseRow(
    d.id,
    w.id,
    { title: 'Original', markdown: '# Notes', values: { [d.properties[1].id]: false } },
    db,
  )
  expect(getStoredPage(row.pageId, w.id, db).page.kind).toBe('row')
  expect(getStoredPage(d.pageId, w.id, db).page.kind).toBe('database')
  expect(getStoredPage(row.pageId, w.id, db).markdown).toContain('Notes')
  const title = d.properties[0].id
  updateStoredDatabaseCell(d.id, w.id, row.id, title, 'Changed', db)
  expect(getStoredPage(row.pageId, w.id, db).page.title).toBe('Changed')
  updateStoredPage(row.pageId, w.id, { title: 'Page side edit' }, db)
  expect(getStoredDatabase(d.id, w.id, db).rows[0].title).toBe('Page side edit')
  deleteStoredDatabaseRow(d.id, w.id, row.id, true, db)
  expect(getStoredPage(row.pageId, w.id, db).page.deletedAt).not.toBeNull()
  expect(queryStoredDatabase(d.id, w.id, {}, db).total).toBe(0)
  deleteStoredDatabaseRow(d.id, w.id, row.id, false, db)
  expect(queryStoredDatabase(d.id, w.id, {}, db).rows[0].values[d.properties[1].id]).toBe(false)
  expect(getStoredPage(row.pageId, w.id, db).markdown).toContain('Notes')
  changeStoredPageTree(row.pageId, w.id, { kind: 'trash' }, db)
  expect(getStoredDatabase(d.id, w.id, db).rows[0].deletedAt).not.toBeNull()
  changeStoredPageTree(row.pageId, w.id, { kind: 'restore' }, db)
  expect(queryStoredDatabase(d.id, w.id, {}, db).total).toBe(1)
})
it('rolls back row page creation and refuses all row writes under a locked database', () => {
  const w = createPageWorkspace('Atomic', db),
    d = createStoredDatabase({ workspaceId: w.id, title: 'Atomic' }, db)
  const initial = listStoredPages(w.id, true, db).length
  expect(() =>
    createStoredDatabaseRow(d.id, w.id, { values: { ['0'.repeat(26)]: 5 } }, db),
  ).toThrow()
  expect(listStoredPages(w.id, true, db)).toHaveLength(initial)
  const row = createStoredDatabaseRow(d.id, w.id, { title: 'One' }, db)
  updateStoredPage(d.pageId, w.id, { locked: true }, db)
  expect(() => deleteStoredDatabaseRow(d.id, w.id, row.id, true, db)).toThrow('locked')
  expect(() => updateStoredDatabaseCell(d.id, w.id, row.id, d.properties[0].id, 'Bad', db)).toThrow(
    'locked',
  )
  expect(() => createStoredDatabaseRow(d.id, w.id, { title: 'Bad' }, db)).toThrow('locked')
  expect(
    db.select().from(workspacePages).where(eq(workspacePages.id, row.pageId)).get()?.title,
  ).toBe('One')
})
it('returns bounded windows with a stable next offset and rejects cross-collection row IDs', () => {
  const w = createPageWorkspace('Window', db),
    d = createStoredDatabase({ workspaceId: w.id, title: 'Window' }, db)
  for (let i = 0; i < 8; i++) createStoredDatabaseRow(d.id, w.id, { title: `Row ${i}` }, db)
  const a = queryStoredDatabase(d.id, w.id, { limit: 3 }, db),
    b = queryStoredDatabase(d.id, w.id, { offset: a.nextOffset!, limit: 3 }, db)
  expect(a.rows).toHaveLength(3)
  expect(a.total).toBe(8)
  expect(a.nextOffset).toBe(3)
  expect(new Set([...a.rows, ...b.rows].map((r) => r.id)).size).toBe(6)
  expect(queryStoredDatabase(d.id, w.id, { search: 'Row 7' }, db).total).toBe(1)
  expect(() => queryStoredDatabase(d.id, w.id, { limit: 1001 }, db)).toThrow('limit')
  const other = createStoredDatabase({ workspaceId: w.id, title: 'Other' }, db)
  expect(() =>
    updateStoredDatabaseCell(other.id, w.id, a.rows[0].id, other.properties[0].id, 'Bad', db),
  ).toThrow('unavailable')
})

it('stores empty typed cells by absence on create and clear, preserving zero and false', () => {
  const w = createPageWorkspace('Empty typed cells', db)
  let d = createStoredDatabase({ workspaceId: w.id, title: 'Blanks' }, db)
  for (const type of ['number', 'checkbox', 'date', 'select', 'multi_select'] as const)
    d = changeStoredProperty(d.id, w.id, { action: 'add', name: type, type }, db)
  const ids = d.properties.slice(1).map((p) => p.id)
  const row = createStoredDatabaseRow(
    d.id,
    w.id,
    { title: 'Blank', values: Object.fromEntries(ids.map((id) => [id, null])) },
    db,
  )
  expect(db.select().from(databaseValues).where(eq(databaseValues.rowId, row.id)).all()).toEqual([])
  updateStoredDatabaseCell(d.id, w.id, row.id, ids[0], 0, db)
  updateStoredDatabaseCell(d.id, w.id, row.id, ids[1], false, db)
  expect(getStoredDatabase(d.id, w.id, db).rows[0].values).toMatchObject({
    [ids[0]]: 0,
    [ids[1]]: false,
  })
  for (const id of ids) updateStoredDatabaseCell(d.id, w.id, row.id, id, null, db)
  expect(db.select().from(databaseValues).where(eq(databaseValues.rowId, row.id)).all()).toEqual([])
  expect(queryStoredDatabase(d.id, w.id, {}, db).rows[0].title).toBe('Blank')
  updateStoredPage(row.pageId, w.id, { locked: true }, db)
  expect(() => updateStoredDatabaseCell(d.id, w.id, row.id, ids[0], null, db)).toThrow('locked')
  expect(getStoredDatabase(d.id, w.id, db).rows[0].values).toEqual({})
})
