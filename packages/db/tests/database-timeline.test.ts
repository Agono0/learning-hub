import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import { createPageWorkspace } from '../src/repos/workspaces'
import {
  createStoredDatabase,
  changeStoredProperty,
  getStoredDatabase,
} from '../src/repos/databases'
import { changeStoredView } from '../src/repos/database-views'
import { createStoredDatabaseRow } from '../src/repos/database-rows'
import { queryStoredTimeline } from '../src/repos/database-timeline'
let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'timeline-')), 'db.sqlite') })
})
it('persists timeline layout/setup and reads date windows without widening workspace or saving drafts', () => {
  const w = createPageWorkspace('Timeline', db),
    other = createPageWorkspace('Other', db)
  let state = createStoredDatabase({ workspaceId: w.id, title: 'Timeline' }, db)
  state = changeStoredProperty(state.id, w.id, { action: 'add', name: 'When', type: 'date' }, db)
  const property = state.properties[1]
  const row = createStoredDatabaseRow(
    state.id,
    w.id,
    { title: 'Due', values: { [property.id]: { start: '2026-12-01', hasTime: false } } },
    db,
  )
  const viewId = state.views[0].id
  state = changeStoredView(
    state.id,
    w.id,
    { action: 'convert', id: viewId, layout: 'timeline' },
    db,
  )
  expect(getStoredDatabase(state.id, w.id, db).views[0].layout).toBe('timeline')
  const config = {
    ...state.views[0].config,
    timeline: { datePropertyId: property.id, zoom: 'week' as const, showToday: true },
  }
  const window = { from: '2026-12-01', until: '2026-12-02', timeZone: 'UTC' }
  expect(() => queryStoredTimeline(state.id, w.id, viewId, undefined, window, db)).toThrow(
    'Choose a date',
  )
  expect(queryStoredTimeline(state.id, w.id, viewId, config, window, db).events[0].row.id).toBe(
    row.id,
  )
  expect(getStoredDatabase(state.id, w.id, db).views[0].config.timeline?.datePropertyId).toBeNull()
  expect(() => queryStoredTimeline(state.id, other.id, viewId, config, window, db)).toThrow()
  state = changeStoredView(
    state.id,
    w.id,
    { action: 'update', view: { ...state.views[0], config } },
    db,
  )
  expect(queryStoredTimeline(state.id, w.id, viewId, undefined, window, db).total).toBe(1)
  state = changeStoredProperty(state.id, w.id, { action: 'trash', id: property.id }, db)
  expect(state.views[0].config.timeline?.datePropertyId).toBeNull()
})
