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
import { queryStoredCalendar } from '../src/repos/database-calendar'
let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'calendar-')), 'db.sqlite') })
})
it('persists calendar layout/setup and reads date windows without widening workspace or saving drafts', () => {
  const w = createPageWorkspace('Calendar', db),
    other = createPageWorkspace('Other', db)
  let state = createStoredDatabase({ workspaceId: w.id, title: 'Calendar' }, db)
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
    { action: 'convert', id: viewId, layout: 'calendar' },
    db,
  )
  expect(getStoredDatabase(state.id, w.id, db).views[0].layout).toBe('calendar')
  const config = {
    ...state.views[0].config,
    calendar: { datePropertyId: property.id, mode: 'month' as const },
  }
  const window = { from: '2026-12-01', until: '2026-12-02', timeZone: 'UTC' }
  expect(() => queryStoredCalendar(state.id, w.id, viewId, undefined, window, db)).toThrow(
    'Choose a date',
  )
  expect(queryStoredCalendar(state.id, w.id, viewId, config, window, db).events[0].row.id).toBe(
    row.id,
  )
  expect(getStoredDatabase(state.id, w.id, db).views[0].config.calendar?.datePropertyId).toBeNull()
  expect(() => queryStoredCalendar(state.id, other.id, viewId, config, window, db)).toThrow()
  state = changeStoredView(
    state.id,
    w.id,
    { action: 'update', view: { ...state.views[0], config } },
    db,
  )
  expect(queryStoredCalendar(state.id, w.id, viewId, undefined, window, db).total).toBe(1)
  state = changeStoredProperty(state.id, w.id, { action: 'trash', id: property.id }, db)
  expect(state.views[0].config.calendar?.datePropertyId).toBeNull()
})
