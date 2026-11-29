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
import { queryStoredChart } from '../src/repos/database-chart'
let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'chart-')), 'db.sqlite') })
})
it('persists chart layout/setup and reads date windows without widening workspace or saving drafts', () => {
  const w = createPageWorkspace('Chart', db),
    other = createPageWorkspace('Other', db)
  let state = createStoredDatabase({ workspaceId: w.id, title: 'Chart' }, db)
  state = changeStoredProperty(state.id, w.id, { action: 'add', name: 'Value', type: 'number' }, db)
  const property = state.properties[1]
  createStoredDatabaseRow(state.id, w.id, { title: 'Due', values: { [property.id]: 4 } }, db)
  const viewId = state.views[0].id
  state = changeStoredView(state.id, w.id, { action: 'convert', id: viewId, layout: 'chart' }, db)
  expect(getStoredDatabase(state.id, w.id, db).views[0].layout).toBe('chart')
  const config = {
    ...state.views[0].config,
    chart: {
      groupPropertyId: null,
      metricPropertyId: property.id,
      chartType: 'number' as const,
      aggregation: 'sum' as const,
      dateGranularity: 'month' as const,
    },
  }
  const window = { timeZone: 'UTC' }
  expect(() =>
    queryStoredChart(
      state.id,
      w.id,
      viewId,
      { ...config, chart: { ...config.chart, metricPropertyId: null } },
      window,
      db,
    ),
  ).toThrow('Choose a number')
  expect(queryStoredChart(state.id, w.id, viewId, config, window, db).total).toBe(4)
  expect(getStoredDatabase(state.id, w.id, db).views[0].config.chart?.metricPropertyId).toBeNull()
  expect(() => queryStoredChart(state.id, other.id, viewId, config, window, db)).toThrow()
  state = changeStoredView(
    state.id,
    w.id,
    { action: 'update', view: { ...state.views[0], config } },
    db,
  )
  expect(queryStoredChart(state.id, w.id, viewId, undefined, window, db).total).toBe(4)
  state = changeStoredProperty(state.id, w.id, { action: 'trash', id: property.id }, db)
  expect(state.views[0].config.chart?.metricPropertyId).toBeNull()
})
