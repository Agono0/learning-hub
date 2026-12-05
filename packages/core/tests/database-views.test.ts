import { describe, expect, it } from 'vitest'
import {
  createDatabase,
  addProperty,
  duplicateView,
  convertView,
  deleteView,
  putView,
  trashProperty,
  validateView,
} from '../src/databases/index'
const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`
const seed = () =>
  addProperty(
    createDatabase({
      id: id(1),
      workspaceId: id(2),
      pageId: id(3),
      title: 'DB',
      titlePropertyId: id(4),
      viewId: id(5),
    }),
    { id: id(6), name: 'Done', type: 'checkbox' },
  )
describe('isolated database views', () => {
  it('duplicates config without copying rows or aliasing nested state', () => {
    const s = seed(),
      n = duplicateView(s, id(5), id(7))
    expect(n.rows).toBe(s.rows)
    n.views[1].config.filter.items.push({ propertyId: id(6), operator: 'eq', value: true })
    expect(n.views[0].config.filter.items).toEqual([])
  })
  it('requires board grouping and preserves filters/sorts during conversion', () => {
    const s = seed(),
      v = {
        ...s.views[0],
        config: {
          ...s.views[0].config,
          sorts: [{ propertyId: id(4), direction: 'asc' as const }],
          filter: {
            op: 'and' as const,
            items: [{ propertyId: id(6), operator: 'eq' as const, value: true }],
          },
        },
      }
    const n = putView(s, v)
    expect(() => convertView(n, id(5), 'board')).toThrow('requires')
    const board = convertView(n, id(5), 'board', id(6))
    expect(board.views[0].config.filter).toEqual(v.config.filter)
    expect(convertView(board, id(5), 'table').views[0].config.sorts).toEqual(v.config.sorts)
  })
  it('refuses last view deletion and moves default when needed', () => {
    const s = seed()
    expect(() => deleteView(s, id(5))).toThrow('last')
    const n = deleteView(duplicateView(s, id(5), id(7)), id(5))
    expect(n.defaultViewId).toBe(id(7))
  })
  it('refuses unknown/deleted visible properties, duplicate sorts and future versions', () => {
    const s = seed()
    for (const config of [
      { ...s.views[0].config, version: 2 },
      { ...s.views[0].config, visiblePropertyIds: [id(99)] },
      {
        ...s.views[0].config,
        sorts: [
          { propertyId: id(4), direction: 'asc' },
          { propertyId: id(4), direction: 'desc' },
        ],
      },
    ])
      expect(() => validateView(s, { ...s.views[0], config } as never)).toThrow()
  })
  it('requires clearing query dependencies before property deletion', () => {
    const s = seed(),
      n = convertView(s, id(5), 'board', id(6))
    expect(() => trashProperty(n, id(6), 1)).toThrow('Remove')
    expect(trashProperty(s, id(6), 1).views[0].config.visiblePropertyIds).toEqual([id(4)])
  })
})

it('calendar conversion permits setup, validates dates and retains config on round trips', () => {
  let state = addProperty(seed(), { id: id(8), name: 'Date', type: 'date' })
  state = convertView(state, id(5), 'calendar')
  expect(state.views[0].config.calendar?.datePropertyId).toBeNull()
  const view = {
    ...state.views[0],
    config: {
      ...state.views[0].config,
      calendar: { datePropertyId: id(8), mode: 'agenda' as const },
    },
  }
  state = putView(state, view)
  state = convertView(convertView(state, id(5), 'table'), id(5), 'calendar')
  expect(state.views[0].config.calendar).toEqual(view.config.calendar)
  expect(() =>
    validateView(state, {
      ...view,
      config: { ...view.config, calendar: { datePropertyId: id(6), mode: 'month' } },
    }),
  ).toThrow('date')
  state = trashProperty(state, id(8), 1)
  expect(state.views[0].config.calendar?.datePropertyId).toBeNull()
})

it('timeline setup persists on duplicate and selected date-property trash returns to setup', () => {
  let state = seed()
  state = addProperty(state, { id: id(9), name: 'When', type: 'date' })
  state = convertView(state, state.views[0].id, 'timeline')
  expect(state.views[0].config.timeline?.datePropertyId).toBeNull()
  state = putView(state, {
    ...state.views[0],
    config: {
      ...state.views[0].config,
      timeline: { datePropertyId: id(9), zoom: 'quarter', showToday: false },
    },
  })
  const copied = duplicateView(state, state.views[0].id, id(10))
  expect(copied.views[1].config.timeline?.zoom).toBe('quarter')
  expect(trashProperty(copied, id(9), 3).views[1].config.timeline?.datePropertyId).toBeNull()
})

it('initializes chart setup, preserves filters and isolates duplicated chart settings', () => {
  const state = convertView(seed(), id(5), 'chart')
  expect(state.views[0].config.chart).toEqual({
    chartType: 'bar',
    groupPropertyId: null,
    metricPropertyId: null,
    aggregation: 'count',
    dateGranularity: 'month',
  })
  const next = duplicateView(state, id(5), id(7))
  next.views[1].config.chart!.chartType = 'number'
  expect(next.views[0].config.chart!.chartType).toBe('bar')
  expect(() =>
    validateView(state, {
      ...state.views[0],
      config: {
        ...state.views[0].config,
        chart: { ...state.views[0].config.chart!, metricPropertyId: id(6) },
      },
    }),
  ).toThrow()
})

it('converts table/list without resetting independent presentation or filters', () => {
  let s = convertView(seed(), id(5), 'list')
  expect(s.views[0].config.list?.density).toBe('default')
  s = convertView(s, id(5), 'table')
  expect(s.views[0].config.table?.rowHeight).toBe('default')
  expect(s.views[0].config.list?.showPropertyIds).toEqual([id(6)])
})
