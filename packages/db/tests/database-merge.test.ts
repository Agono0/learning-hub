/** DBS-469 on the server: a merge is a preview, a commit and one undo that puts the group back. */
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
import {
  mergeStoredRows,
  undoStoredMerge,
  listStoredDatabaseTrash,
} from '../src/repos/database-bulk'
let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'merge-')), 'db.sqlite') })
})
function fixture() {
  const workspace = createPageWorkspace('Merge', db)
  let database = createStoredDatabase({ workspaceId: workspace.id, title: 'Merge' }, db)
  database = changeStoredProperty(
    database.id,
    workspace.id,
    { action: 'add', name: 'Score', type: 'number' },
    db,
  )
  const [one, two] = ['Acme', 'Acme Inc'].map((title) =>
    createStoredDatabaseRow(database.id, workspace.id, { title }, db),
  )
  updateStoredDatabaseCell(database.id, workspace.id, two.id, database.properties[1].id, 9, db)
  return { w: workspace.id, d: database.id, p: database.properties[1].id, one, two }
}
it('previews without writing, then commits the survivor and trashes the absorbed row', () => {
  const { w, d, p, one, two } = fixture(),
    input = { survivorId: one.id, absorbedIds: [two.id], picks: { [p]: two.id } }
  const preview = mergeStoredRows(d, w, input, undefined, db)
  expect(preview.committed).toBe(false)
  expect(getStoredDatabase(d, w, db).rows.find((r) => r.id === one.id)?.values[p]).toBeUndefined()
  const result = mergeStoredRows(d, w, input, preview.fingerprint, db)
  expect(result.committed).toBe(true)
  expect(result.undoToken).toBeTruthy()
  const state = getStoredDatabase(d, w, db)
  expect(state.rows.find((r) => r.id === one.id)?.values[p]).toBe(9)
  expect(state.rows.find((r) => r.id === two.id)?.deletedAt).not.toBeNull()
  expect(listStoredDatabaseTrash(d, w, db).map((r) => r.id)).toContain(two.id)
})
it('undoes the merge and puts the absorbed row back out of the trash', () => {
  const { w, d, p, one, two } = fixture(),
    input = { survivorId: one.id, absorbedIds: [two.id] },
    preview = mergeStoredRows(d, w, input, undefined, db),
    result = mergeStoredRows(d, w, input, preview.fingerprint, db)
  undoStoredMerge(d, w, result.undoToken!, db)
  const state = getStoredDatabase(d, w, db)
  expect(state.rows.find((r) => r.id === two.id)?.deletedAt).toBeNull()
  expect(state.rows.find((r) => r.id === one.id)?.values[p]).toBeUndefined()
  expect(() => undoStoredMerge(d, w, result.undoToken!, db)).toThrow('unavailable')
})
it('refuses a commit whose preview no longer matches', () => {
  const { w, d, one, two } = fixture(),
    input = { survivorId: one.id, absorbedIds: [two.id] },
    preview = mergeStoredRows(d, w, input, undefined, db)
  expect(() =>
    mergeStoredRows(d, w, { ...input, absorbedIds: [] }, preview.fingerprint, db),
  ).toThrow()
})
