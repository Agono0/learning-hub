import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { initDb, type LearningHubDB, workspacePages } from '../src/index'
import { createPageWorkspace } from '../src/repos/workspaces'
import {
  createStoredDatabase,
  getStoredDatabase,
  changeStoredProperty,
} from '../src/repos/databases'
import { importStoredDatabase, exportStoredDatabase } from '../src/repos/database-transfer'
import { createStoredDatabaseRow } from '../src/repos/database-rows'
import { getStoredPage, updateStoredPage } from '../src/repos/pages'
import type { DatabaseImportInput } from '@learning-hub/core/databases/csv-import'
let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'database-transfer-')), 'db.sqlite') })
})
function setup() {
  const workspace = createPageWorkspace('Transfer', db)
  let database = createStoredDatabase({ workspaceId: workspace.id, title: 'CSV' }, db)
  database = changeStoredProperty(
    database.id,
    workspace.id,
    { action: 'add', name: 'Score', type: 'number' },
    db,
  )
  const input: DatabaseImportInput = {
    source: 'Title,Score\nأمل,42\nOther,wrong',
    header: true,
    mapping: database.properties.map((p) => p.id),
    locale: { decimal: '.', dateOrder: 'iso' },
    onDuplicate: 'skip',
    createOptions: false,
  }
  return { workspace, database, input }
}
it('previews without writes, then creates real row pages and cells atomically', () => {
  const { workspace: w, database: d, input } = setup()
  const preview = importStoredDatabase(d.id, w.id, input, undefined, db)
  expect(preview.committed).toBe(false)
  expect(getStoredDatabase(d.id, w.id, db).rows).toHaveLength(0)
  expect(preview.plan.issues[0].reason).toBe('bad_number')
  const committed = importStoredDatabase(d.id, w.id, input, preview.plan.fingerprint, db)
  expect(committed.committed).toBe(true)
  const state = getStoredDatabase(d.id, w.id, db)
  expect(state.rows[0].title).toBe('أمل')
  expect(state.rows[0].values[d.properties[1].id]).toBe(42)
  const page = getStoredPage(state.rows[0].pageId, w.id, db)
  expect(page.page.kind).toBe('row')
  expect(page.page.parentId).toBe(d.pageId)
  expect(page.markdown).toBe('')
  expect(page.bodyError).toBeNull()
  expect(exportStoredDatabase(d.id, w.id, { format: 'csv' }, db)).toContain('أمل,42')
  expect(() => importStoredDatabase(d.id, w.id, input, preview.plan.fingerprint, db)).toThrow(
    'Preview again',
  )
})
it('rejects changed snapshots, wrong scopes and locks, while locked reads still export', () => {
  const { workspace: w, database: d, input } = setup(),
    other = createPageWorkspace('Other', db)
  const p = importStoredDatabase(d.id, w.id, input, undefined, db)
  createStoredDatabaseRow(d.id, w.id, { title: 'Concurrent edit' }, db)
  expect(() => importStoredDatabase(d.id, w.id, input, p.plan.fingerprint, db)).toThrow()
  expect(() => importStoredDatabase(d.id, other.id, input, undefined, db)).toThrow()
  updateStoredPage(d.pageId, w.id, { locked: true }, db)
  expect(() => importStoredDatabase(d.id, w.id, input, undefined, db)).toThrow()
  expect(exportStoredDatabase(d.id, w.id, { format: 'markdown' }, db)).toContain('Concurrent edit')
})
it('rolls back page, values and option writes on any storage failure', () => {
  const { workspace: w, database: d, input } = setup()
  const state = changeStoredProperty(
    d.id,
    w.id,
    { action: 'add', name: 'Status', type: 'select' },
    db,
  )
  const options = {
    ...input,
    source: 'T,N,S\nGood,1,New\nFAIL,2,New',
    mapping: state.properties.map((p) => p.id),
    createOptions: true,
  }
  const p = importStoredDatabase(d.id, w.id, options, undefined, db)
  const client = (db as unknown as { $client: { exec(sql: string): void } }).$client
  client.exec(
    "CREATE TEMP TRIGGER transfer_fail BEFORE INSERT ON workspace_pages WHEN NEW.title = 'FAIL' BEGIN SELECT RAISE(ABORT, 'test failure'); END;",
  )
  try {
    expect(() => importStoredDatabase(d.id, w.id, options, p.plan.fingerprint, db)).toThrow(
      'test failure',
    )
  } finally {
    client.exec('DROP TRIGGER transfer_fail')
  }
  const after = getStoredDatabase(d.id, w.id, db)
  expect(after.rows).toHaveLength(0)
  expect(after.properties[2].config.options).toEqual([])
  expect(
    db.select().from(workspacePages).where(eq(workspacePages.parentId, d.pageId)).all(),
  ).toHaveLength(0)
})

it('imports blank typed cells as absent values rather than SQL NULL', () => {
  const { workspace: w, database: d, input } = setup()
  const blank = { ...input, source: 'Title,Score\nBlank,' }
  const preview = importStoredDatabase(d.id, w.id, blank, undefined, db)
  expect(preview.plan.issues).toEqual([])
  expect(importStoredDatabase(d.id, w.id, blank, preview.plan.fingerprint, db).committed).toBe(true)
  expect(getStoredDatabase(d.id, w.id, db).rows[0].values[d.properties[1].id]).toBeUndefined()
})
