import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  findings,
  parseUpserts,
  regressions,
  schemaColumns,
  staleEntries,
  summaryLine,
} from './check-upsert-scope.mjs'

const FILE = 'packages/db/src/repos/example.ts'

const UNGUARDED = `
  db.insert(workspacePages)
    .values(page)
    .onConflictDoUpdate({ target: workspacePages.id, set: page })
    .run()
`

const GUARDED = `
  assertScopeHeld(db, {
    table: workspacePages,
    tableName: 'workspace_pages',
    key: eq(workspacePages.id, page.id),
    column: workspacePages.workspaceId,
    expected: page.workspaceId,
  })
  db.insert(workspacePages)
    .values(page)
    .onConflictDoUpdate({
      target: workspacePages.id,
      set: page,
      setWhere: scopeHeld(workspacePages.workspaceId, page.workspaceId),
    })
    .run()
`

const SCOPED_TARGET = `
  db.insert(courseFeedbackNotes)
    .values(values)
    .onConflictDoUpdate({
      target: [courseFeedbackNotes.workspaceId, courseFeedbackNotes.id],
      set: { body: values.body, updatedAt: values.updatedAt },
    })
    .run()
`

const TABLES = {
  workspacePages: ['id', 'workspaceId', 'title', 'updatedAt'],
  courseFeedbackNotes: ['id', 'workspaceId', 'body', 'updatedAt'],
  plainRows: ['id', 'value'],
}

test('reads the table, the conflict target and the update set of a site', () => {
  const [site] = parseUpserts(FILE, UNGUARDED)
  assert.equal(site.table, 'workspacePages')
  assert.deepEqual(site.targets, ['id'])
  assert.equal(site.wholeRow, true)
  assert.equal(site.guarded, false)
})

test('an object set lists its keys and is not a whole row', () => {
  const [site] = parseUpserts(FILE, SCOPED_TARGET)
  assert.deepEqual(site.setKeys, ['body', 'updatedAt'])
  assert.equal(site.wholeRow, false)
})

test('a site whose conflict target does not pin the scope column is a finding', () => {
  const found = findings(parseUpserts(FILE, UNGUARDED), TABLES)
  assert.equal(found.length, 1)
  assert.equal(found[0].kind, 'move')
  assert.equal(found[0].column, 'workspaceId')
  assert.match(found[0].key, /workspacePages\|id\|move$/)
})

test('the guard takes a site out of the findings', () => {
  assert.deepEqual(findings(parseUpserts(FILE, GUARDED), TABLES), [])
})

test('a target that already carries the scope column is not a finding', () => {
  assert.deepEqual(findings(parseUpserts(FILE, SCOPED_TARGET), TABLES), [])
})

test('a table with no scope column is not a finding', () => {
  const src = `
  db.insert(plainRows)
    .values(row)
    .onConflictDoUpdate({ target: plainRows.id, set: row })
    .run()
`
  assert.deepEqual(findings(parseUpserts(FILE, src), TABLES), [])
})

test('two sites on the same table and target get distinct keys', () => {
  const found = findings(parseUpserts(FILE, UNGUARDED + UNGUARDED), TABLES)
  assert.equal(found.length, 2)
  assert.notEqual(found[0].key, found[1].key)
})

test('a finding the baseline does not allow is a regression', () => {
  const found = findings(parseUpserts(FILE, UNGUARDED), TABLES)
  assert.equal(regressions(found, {}).length, 1)
  assert.equal(regressions(found, { [found[0].key]: 'why' }).length, 0)
})

test('a baseline entry with no finding behind it is stale', () => {
  const stale = staleEntries([], { 'some/file.ts|someTable|id|move': 'why' })
  assert.deepEqual(stale, ['some/file.ts|someTable|id|move'])
})

test('the summary says how many upserts exist, not only how many are unguarded', () => {
  const line = summaryLine([{ kind: 'move' }, { kind: 'rewrite' }], { a: 'x', b: 'y' }, false, 133)
  assert.match(line, /2 of 133 upserts are unguarded/)
  assert.match(line, /the baseline allows 2/)
  assert.match(line, /FAIL/)
})

test('the schema reader finds the scope columns of a real table', () => {
  const tables = schemaColumns()
  assert.ok(tables.workspacePages.includes('workspaceId'))
  assert.ok(tables.pageSearchIndex.includes('workspaceId'))
  assert.ok(tables.databaseProperties.includes('databaseId'))
})
