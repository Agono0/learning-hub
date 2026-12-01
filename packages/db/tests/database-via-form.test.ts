/** DBS-298: a row that came in through a form carries the marker, and a grid row does not. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { createPageWorkspace } from '../src/repos/workspaces'
import { createStoredDatabase, getStoredDatabase } from '../src/repos/databases'
import { createStoredDatabaseRow } from '../src/repos/database-rows'
let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'via-form-')), 'db.sqlite') })
})
function fixture() {
  const workspace = createPageWorkspace('Via form', db)
  const database = createStoredDatabase({ workspaceId: workspace.id, title: 'Via form' }, db)
  return { w: workspace.id, d: database.id }
}
it('marks a submitted row with the form that created it', () => {
  const { w, d } = fixture()
  const row = createStoredDatabaseRow(d, w, { title: 'From the form', viaForm: 'form-123' }, db)
  const state = getStoredDatabase(d, w, db)
  expect(state.rows.find((r) => r.id === row.id)?.viaForm).toBe('form-123')
})
it('leaves a row created in the grid unmarked', () => {
  const { w, d } = fixture()
  const row = createStoredDatabaseRow(d, w, { title: 'Typed here' }, db)
  const state = getStoredDatabase(d, w, db)
  expect(state.rows.find((r) => r.id === row.id)?.viaForm).toBeUndefined()
})
