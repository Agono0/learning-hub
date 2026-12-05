/**
 * The write side of a database relation against a real database (DBS-120 rules 4 to 6): what
 * points at a row, and the repair of a dangling reference through the ordinary cell write.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import {
  changeStoredProperty,
  createStoredDatabase,
  getStoredDatabase,
} from '../src/repos/databases'
import { createStoredDatabaseRow, updateStoredDatabaseCell } from '../src/repos/database-rows'
import {
  relationSourcesFor,
  repairStoredRelation,
  setStoredRelation,
} from '../src/repos/database-relations'
import { createPageWorkspace } from '../src/repos/workspaces'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'dbrelations-')), 'db.sqlite') })
})

it('names the rows that point at a target, and repairs a dangling reference', () => {
  const w = createPageWorkspace('Relations', db)
  const targets = createStoredDatabase({ workspaceId: w.id, title: 'People' }, db)
  let sources = createStoredDatabase({ workspaceId: w.id, title: 'Projects' }, db)
  sources = changeStoredProperty(
    sources.id,
    w.id,
    {
      action: 'add',
      name: 'People',
      type: 'relation',
      config: { relationId: targets.id, cardinality: 'many' },
    },
    db,
  )
  const propertyId = sources.properties.find((p) => p.type === 'relation')!.id
  const alice = createStoredDatabaseRow(targets.id, w.id, { title: 'Alice' }, db)
  const bob = createStoredDatabaseRow(targets.id, w.id, { title: 'Bob' }, db)
  const site = createStoredDatabaseRow(sources.id, w.id, { title: 'Site' }, db)
  const app = createStoredDatabaseRow(sources.id, w.id, { title: 'App' }, db)

  updateStoredDatabaseCell(sources.id, w.id, site.id, propertyId, [alice.id, bob.id], db)
  updateStoredDatabaseCell(sources.id, w.id, app.id, propertyId, [alice.id], db)

  // Rule 4: the reverse side answers from the same cells the grid renders.
  expect(
    relationSourcesFor(
      { databaseId: sources.id, workspaceId: w.id, propertyId, targetRowId: alice.id },
      { db },
    ),
  ).toEqual([site.id, app.id])
  expect(
    relationSourcesFor(
      { databaseId: sources.id, workspaceId: w.id, propertyId, targetRowId: bob.id },
      { db },
    ),
  ).toEqual([site.id])

  // Rule 6: a dangling id can be dropped, and the live targets keep their order.
  updateStoredDatabaseCell(sources.id, w.id, site.id, propertyId, ['ghost', alice.id, bob.id], db)
  expect(
    repairStoredRelation(
      {
        databaseId: sources.id,
        workspaceId: w.id,
        rowId: site.id,
        propertyId,
        danglingId: 'ghost',
        replacement: null,
      },
      { db },
    ),
  ).toEqual([alice.id, bob.id])
  const stored = getStoredDatabase(sources.id, w.id, db).rows.find((r) => r.id === site.id)!
  expect(stored.values[propertyId]).toEqual([alice.id, bob.id])

  // A repair can point the reference at a live row instead of dropping it.
  updateStoredDatabaseCell(sources.id, w.id, site.id, propertyId, ['ghost', alice.id], db)
  expect(
    repairStoredRelation(
      {
        databaseId: sources.id,
        workspaceId: w.id,
        rowId: site.id,
        propertyId,
        danglingId: 'ghost',
        replacement: bob.id,
      },
      { db },
    ),
  ).toEqual([alice.id, bob.id])
})

it('writes a relation cell but refuses a target that is not a live row', () => {
  const w = createPageWorkspace('Relations write', db)
  const targets = createStoredDatabase({ workspaceId: w.id, title: 'People' }, db)
  let sources = createStoredDatabase({ workspaceId: w.id, title: 'Projects' }, db)
  sources = changeStoredProperty(
    sources.id,
    w.id,
    {
      action: 'add',
      name: 'People',
      type: 'relation',
      config: { relationId: targets.id, cardinality: 'many' },
    },
    db,
  )
  const propertyId = sources.properties.find((p) => p.type === 'relation')!.id
  const alice = createStoredDatabaseRow(targets.id, w.id, { title: 'Alice' }, db)
  const site = createStoredDatabaseRow(sources.id, w.id, { title: 'Site' }, db)

  expect(
    setStoredRelation(
      {
        databaseId: sources.id,
        workspaceId: w.id,
        rowId: site.id,
        propertyId,
        targetIds: [alice.id],
      },
      { db },
    ),
  ).toEqual([alice.id])

  // A row that is not in the target database is refused rather than saved as a dangling cell.
  expect(() =>
    setStoredRelation(
      {
        databaseId: sources.id,
        workspaceId: w.id,
        rowId: site.id,
        propertyId,
        targetIds: ['01M8ZZZZZZZZZZZZZZZZZZZZZZ'],
      },
      { db },
    ),
  ).toThrow(/not_a_live_row/)
  expect(
    getStoredDatabase(sources.id, w.id, db).rows.find((r) => r.id === site.id)!.values[propertyId],
  ).toEqual([alice.id])
})
