import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { initDb, type LearningHubDB, databaseValues, databaseRows } from '../src/index'
import {
  createStoredDatabase,
  getStoredDatabase,
  changeStoredProperty,
  listStoredDatabases,
} from '../src/repos/databases'
import { createStoredDatabaseRow, updateStoredDatabaseCell } from '../src/repos/database-rows'
import { changeStoredView } from '../src/repos/database-views'
import { createPageWorkspace } from '../src/repos/workspaces'
import { updateStoredPage } from '../src/repos/pages'
let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'databases-')), 'db.sqlite') })
})
it('creates an isolated collection with stable property and view identities', () => {
  const w = createPageWorkspace('DB one', db),
    other = createPageWorkspace('DB two', db)
  let d = createStoredDatabase({ workspaceId: w.id, title: 'قراءة' }, db)
  expect(d.properties.map((p) => p.type)).toEqual(['title'])
  expect(d.views).toHaveLength(1)
  expect(listStoredDatabases(other.id, db)).toEqual([])
  expect(() => getStoredDatabase(d.id, other.id, db)).toThrow('unavailable')
  d = changeStoredProperty(d.id, w.id, { action: 'add', name: 'Score', type: 'number' }, db)
  const p = d.properties[1],
    row = createStoredDatabaseRow(d.id, w.id, { title: 'Book', values: { [p.id]: 0 } }, db)
  const before = db.select().from(databaseValues).where(eq(databaseValues.rowId, row.id)).all()
  d = changeStoredProperty(d.id, w.id, { action: 'rename', id: p.id, name: 'Rating' }, db)
  d = changeStoredProperty(d.id, w.id, { action: 'reorder', ids: [p.id, d.properties[0].id] }, db)
  expect(db.select().from(databaseValues).where(eq(databaseValues.rowId, row.id)).all()).toEqual(
    before,
  )
  d = changeStoredProperty(d.id, w.id, { action: 'trash', id: p.id }, db)
  expect(d.rows[0].values[p.id]).toBe(0)
  d = changeStoredProperty(d.id, w.id, { action: 'restore', id: p.id }, db)
  expect(d.rows[0].values[p.id]).toBe(0)
  expect(() =>
    changeStoredProperty(
      d.id,
      w.id,
      { action: 'trash', id: d.properties.find((p) => p.type === 'title')!.id },
      db,
    ),
  ).toThrow('title')
})
it('rolls back invalid cell writes and page creation together', () => {
  const w = createPageWorkspace('Rollback', db)
  let d = createStoredDatabase({ workspaceId: w.id, title: 'Safe' }, db)
  d = changeStoredProperty(d.id, w.id, { action: 'add', name: 'Number', type: 'number' }, db)
  expect(() =>
    createStoredDatabaseRow(d.id, w.id, { values: { [d.properties[1].id]: 'bad' } }, db),
  ).toThrow('finite')
  expect(getStoredDatabase(d.id, w.id, db).rows).toHaveLength(0)
  expect(
    db.select().from(databaseRows).where(eq(databaseRows.databaseId, d.id)).all(),
  ).toHaveLength(0)
  const row = createStoredDatabaseRow(d.id, w.id, { title: 'Locked' }, db)
  updateStoredPage(row.pageId, w.id, { locked: true }, db)
  expect(() => updateStoredDatabaseCell(d.id, w.id, row.id, d.properties[1].id, 9, db)).toThrow(
    'locked',
  )
  expect(getStoredDatabase(d.id, w.id, db).rows[0].values).toEqual({})
})
it('persists independent views and refuses deleting the last view', () => {
  const w = createPageWorkspace('Views', db)
  let d = createStoredDatabase({ workspaceId: w.id, title: 'Views' }, db)
  expect(() => changeStoredView(d.id, w.id, { action: 'delete', id: d.defaultViewId }, db)).toThrow(
    'last',
  )
  const original = d.views[0]
  d = changeStoredView(d.id, w.id, { action: 'duplicate', id: original.id }, db)
  const copy = d.views.find((v) => v.id !== original.id)!
  copy.name = 'Arabic'
  copy.config.sorts = [{ propertyId: d.properties[0].id, direction: 'desc' }]
  d = changeStoredView(d.id, w.id, { action: 'update', view: copy }, db)
  expect(d.views.find((v) => v.id === original.id)).toEqual(original)
  d = changeStoredView(d.id, w.id, { action: 'default', id: copy.id }, db)
  d = changeStoredView(d.id, w.id, { action: 'delete', id: copy.id }, db)
  expect(d.defaultViewId).toBe(original.id)
})

it('creates fresh views without inheriting filters while duplicate keeps saved config', () => {
  const w = createPageWorkspace('Fresh view', db)
  let d = createStoredDatabase({ workspaceId: w.id, title: 'Fresh' }, db)
  const source = d.views[0]
  d = changeStoredView(
    d.id,
    w.id,
    {
      action: 'update',
      view: {
        ...source,
        config: {
          ...source.config,
          filter: {
            op: 'and',
            items: [{ propertyId: d.properties[0].id, operator: 'contains', value: 'Saved' }],
          },
          sorts: [{ propertyId: d.properties[0].id, direction: 'desc' }],
        },
      },
    },
    db,
  )
  d = changeStoredView(d.id, w.id, { action: 'add', name: 'New table', layout: 'table' }, db)
  const fresh = d.views.find((v) => v.name === 'New table')!
  expect(fresh.config.filter.items).toEqual([])
  expect(fresh.config.sorts).toEqual([])
  d = changeStoredView(d.id, w.id, { action: 'duplicate', id: source.id }, db)
  expect(d.views.find((v) => v.name === 'Table copy')!.config.filter.items).toHaveLength(1)
})

it('creates a calendar view with explicit unset date setup without a schema migration', () => {
  const w = createPageWorkspace('Calendar setup', db)
  const d = createStoredDatabase({ workspaceId: w.id, title: 'Calendar' }, db)
  const next = changeStoredView(
    d.id,
    w.id,
    { action: 'add', name: 'Calendar', layout: 'calendar' },
    db,
  )
  const view = next.views.find((v) => v.name === 'Calendar')!
  expect(view.config.calendar).toEqual({ datePropertyId: null, mode: 'month' })
  expect(getStoredDatabase(d.id, w.id, db).views.find((v) => v.id === view.id)?.layout).toBe(
    'calendar',
  )
})

it('adds a timeline view with explicit null setup in existing layout/config columns', () => {
  const workspace = createPageWorkspace('Timeline setup', db)
  const database = createStoredDatabase({ workspaceId: workspace.id, title: 'Timeline' }, db)
  const next = changeStoredView(
    database.id,
    workspace.id,
    { action: 'add', name: 'Timeline', layout: 'timeline' },
    db,
  )
  expect(next.views.find((view) => view.name === 'Timeline')?.config.timeline).toEqual({
    datePropertyId: null,
    zoom: 'week',
    showToday: true,
  })
  expect(getStoredDatabase(database.id, workspace.id, db).views).toHaveLength(2)
})

it('persists explicit chart setup with the existing text layout column', () => {
  const w = createPageWorkspace('Chart setup', db),
    d = createStoredDatabase({ workspaceId: w.id, title: 'Chart' }, db),
    next = changeStoredView(d.id, w.id, { action: 'add', name: 'Chart', layout: 'chart' }, db),
    view = next.views.find((v) => v.name === 'Chart')!
  expect(view.config.chart?.groupPropertyId).toBeNull()
  expect(getStoredDatabase(d.id, w.id, db).views.find((v) => v.id === view.id)?.layout).toBe(
    'chart',
  )
})

it('persists list/table settings, duplicates independently and cleans trashed property presentation', () => {
  const w = createPageWorkspace('Presentation', db)
  let d = createStoredDatabase({ workspaceId: w.id, title: 'Saved presentation' }, db)
  d = changeStoredProperty(d.id, w.id, { action: 'add', name: 'Label', type: 'text' }, db)
  const p = d.properties[1].id,
    viewId = d.views[0].id
  d = changeStoredView(d.id, w.id, { action: 'convert', id: viewId, layout: 'list' }, db)
  expect(d.views[0].config.list?.showPropertyIds).toEqual([p])
  d = changeStoredView(
    d.id,
    w.id,
    {
      action: 'update',
      view: {
        ...d.views[0],
        config: {
          ...d.views[0].config,
          table: {
            columnWidths: { [p]: 60 },
            pinnedPropertyIds: [p],
            rowHeight: 'tall',
            wrapCells: true,
          },
          list: { showPropertyIds: [p], density: 'compact' },
        },
      },
    },
    db,
  )
  d = changeStoredView(d.id, w.id, { action: 'duplicate', id: viewId }, db)
  expect(getStoredDatabase(d.id, w.id, db).views[1].config).toEqual(d.views[0].config)
  d = changeStoredView(d.id, w.id, { action: 'convert', id: viewId, layout: 'table' }, db)
  expect(d.views[0].config.table?.columnWidths[p]).toBe(60)
  d = changeStoredProperty(d.id, w.id, { action: 'trash', id: p }, db)
  for (const v of d.views) {
    expect(v.config.table?.pinnedPropertyIds).toEqual([])
    expect(v.config.table?.columnWidths).toEqual({})
    expect(v.config.list?.showPropertyIds).toEqual([])
  }
})
