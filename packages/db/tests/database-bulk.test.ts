import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { createPageWorkspace } from '../src/repos/workspaces'
import {
  createStoredDatabase,
  getStoredDatabase,
  changeStoredProperty,
} from '../src/repos/databases'
import { createStoredDatabaseRow, updateStoredDatabaseCell } from '../src/repos/database-rows'
import { bulkStoredRows, undoStoredBulk, listStoredDatabaseTrash } from '../src/repos/database-bulk'
import { updateStoredPage } from '../src/repos/pages'
let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'bulk-')), 'db.sqlite') })
})
function fixture() {
  const workspace = createPageWorkspace('Bulk', db)
  let database = createStoredDatabase({ workspaceId: workspace.id, title: 'Bulk' }, db)
  database = changeStoredProperty(
    database.id,
    workspace.id,
    { action: 'add', name: 'Score', type: 'number' },
    db,
  )
  const rows = ['One', 'Two', 'Three'].map((title) =>
    createStoredDatabaseRow(database.id, workspace.id, { title }, db),
  )
  return { w: workspace.id, d: database.id, p: database.properties[1].id, rows }
}
it('previews no writes, commits permitted snapshot only, undo preserves later edits', () => {
  const { w, d, p, rows } = fixture()
  updateStoredPage(rows[2].pageId, w, { locked: true }, db)
  const input = {
    rowIds: rows.map((r) => r.id),
    change: { kind: 'cell', propertyId: p, mode: 'set', value: 7 },
  } as const
  const preview = bulkStoredRows(d, w, input, undefined, db)
  expect(preview.plan.refused).toHaveLength(1)
  expect(getStoredDatabase(d, w, db).rows[0].values[p]).toBeUndefined()
  const result = bulkStoredRows(d, w, input, preview.plan.fingerprint, db)
  expect(result.plan.succeeded).toHaveLength(2)
  expect(result.undoToken).toBeTruthy()
  updateStoredDatabaseCell(d, w, rows[0].id, p, 9, db)
  const undo = undoStoredBulk(d, w, result.undoToken!, db)
  expect(undo.plan.refused[0].code).toBe('undo_conflict')
  expect(undo.plan.succeeded).toHaveLength(1)
  const state = getStoredDatabase(d, w, db)
  expect(state.rows[0].values[p]).toBe(9)
  expect(state.rows[1].values[p]).toBeUndefined()
  expect(() => undoStoredBulk(d, w, result.undoToken!, db)).toThrow('unavailable')
})
it('trashes and restores real row page operations, title edits never become stored values', () => {
  const { w, d, rows } = fixture(),
    input = { rowIds: [rows[0].id], change: { kind: 'trash' as const } }
  const preview = bulkStoredRows(d, w, input, undefined, db),
    result = bulkStoredRows(d, w, input, preview.plan.fingerprint, db)
  expect(listStoredDatabaseTrash(d, w, db).map((r) => r.id)).toContain(rows[0].id)
  undoStoredBulk(d, w, result.undoToken!, db)
  expect(listStoredDatabaseTrash(d, w, db)).toHaveLength(0)
  const titleId = getStoredDatabase(d, w, db).properties[0].id
  const title = {
    rowIds: [rows[0].id],
    change: { kind: 'cell' as const, propertyId: titleId, mode: 'set' as const, value: 'One' },
  }
  const p = bulkStoredRows(d, w, title, undefined, db)
  bulkStoredRows(d, w, title, p.plan.fingerprint, db)
  expect(getStoredDatabase(d, w, db).rows[0].values[titleId]).toBeUndefined()
})
it('wrong scope, stale previews and unexpected storage errors never leave partial writes', () => {
  const { w, d, p, rows } = fixture(),
    other = createPageWorkspace('Other', db)
  const input = {
    rowIds: rows.map((r) => r.id),
    change: { kind: 'cell', propertyId: p, mode: 'set', value: 3 },
  } as const
  expect(() => bulkStoredRows(d, other.id, input, undefined, db)).toThrow()
  const preview = bulkStoredRows(d, w, input, undefined, db)
  updateStoredDatabaseCell(d, w, rows[0].id, p, 8, db)
  expect(() => bulkStoredRows(d, w, input, preview.plan.fingerprint, db)).toThrow('Preview again')
  const fresh = bulkStoredRows(d, w, input, undefined, db),
    client = (db as unknown as { $client: { exec(s: string): void } }).$client
  client.exec(
    `CREATE TEMP TRIGGER bulk_fail BEFORE INSERT ON db_values WHEN NEW.row_id = '${rows[1].id}' BEGIN SELECT RAISE(ABORT, 'bulk storage failure'); END;`,
  )
  try {
    expect(() => bulkStoredRows(d, w, input, fresh.plan.fingerprint, db)).toThrow(
      'bulk storage failure',
    )
  } finally {
    client.exec('DROP TRIGGER bulk_fail')
  }
  expect(getStoredDatabase(d, w, db).rows[0].values[p]).toBe(8)
  expect(getStoredDatabase(d, w, db).rows[1].values[p]).toBeUndefined()
})

it('clear deletes SQL values while zero and false are preserved, and trash restore is scoped', () => {
  const { w, d, p, rows } = fixture()
  function apply(change: Parameters<typeof bulkStoredRows>[2]['change']) {
    const input = { rowIds: [rows[0].id], change }
    const preview = bulkStoredRows(d, w, input, undefined, db)
    return bulkStoredRows(d, w, input, preview.plan.fingerprint, db)
  }
  apply({ kind: 'cell', propertyId: p, mode: 'set', value: 0 })
  expect(getStoredDatabase(d, w, db).rows[0].values[p]).toBe(0)
  const cleared = apply({ kind: 'cell', propertyId: p, mode: 'clear' })
  expect(getStoredDatabase(d, w, db).rows[0].values[p]).toBeUndefined()
  undoStoredBulk(d, w, cleared.undoToken!, db)
  expect(getStoredDatabase(d, w, db).rows[0].values[p]).toBe(0)
  const checkbox = changeStoredProperty(
    d,
    w,
    { action: 'add', name: 'Done', type: 'checkbox' },
    db,
  ).properties.find((prop) => prop.name === 'Done')!
  apply({ kind: 'cell', propertyId: checkbox.id, mode: 'set', value: false })
  expect(getStoredDatabase(d, w, db).rows[0].values[checkbox.id]).toBe(false)
  apply({ kind: 'trash' })
  const restored = apply({ kind: 'restore' })
  expect(restored.plan.succeeded).toEqual([rows[0].id])
  expect(listStoredDatabaseTrash(d, w, db)).toEqual([])
})
