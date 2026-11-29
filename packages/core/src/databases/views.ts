import {
  validatePresentation,
  defaultListPresentation,
  defaultTablePresentation,
} from './presentation'
import { between, isPosition } from '../blocks/order'
import { validateFilter } from './filters'
import { activeProperty, databaseId, databaseName, dbAssert } from './validation'
import { DATABASE_LIMITS, type DatabaseState, type DatabaseView, type ViewConfig } from './types'

export function defaultViewConfig(propertyIds: string[]): ViewConfig {
  return {
    version: 1,
    visiblePropertyIds: [...propertyIds],
    filter: { op: 'and', items: [] },
    sorts: [],
    groupBy: null,
    showNewProperties: true,
  }
}
export function validateView(state: DatabaseState, view: DatabaseView): void {
  databaseId(view.id)
  databaseName(view.name)
  dbAssert(
    ['table', 'board', 'calendar', 'timeline', 'chart', 'list'].includes(view.layout),
    'invalid_layout',
    'Unsupported database layout',
  )
  dbAssert(isPosition(view.position), 'invalid_position', 'Invalid view position')
  const c = view.config
  dbAssert(
    c &&
      c.version === 1 &&
      Array.isArray(c.visiblePropertyIds) &&
      Array.isArray(c.sorts) &&
      typeof c.showNewProperties === 'boolean',
    'invalid_view',
    'Unsupported view configuration',
  )
  dbAssert(
    c.visiblePropertyIds.length <= DATABASE_LIMITS.properties &&
      new Set(c.visiblePropertyIds).size === c.visiblePropertyIds.length,
    'invalid_view',
    'Visible properties must be unique',
  )
  c.visiblePropertyIds.forEach((id) => activeProperty(state, id))
  if (c.calendar !== undefined) {
    dbAssert(
      c.calendar &&
        typeof c.calendar === 'object' &&
        ['month', 'agenda'].includes(c.calendar.mode) &&
        Object.keys(c.calendar).every((k) => ['datePropertyId', 'mode'].includes(k)),
      'invalid_calendar',
      'Invalid calendar settings',
    )
    if (c.calendar.datePropertyId !== null)
      dbAssert(
        activeProperty(state, c.calendar.datePropertyId).type === 'date',
        'invalid_calendar',
        'Calendar requires a date property',
      )
  }
  if (c.timeline !== undefined) {
    const settings = c.timeline
    dbAssert(
      settings &&
        typeof settings === 'object' &&
        ['day', 'week', 'month', 'quarter'].includes(settings.zoom) &&
        typeof settings.showToday === 'boolean' &&
        Object.keys(settings).every((key) => ['datePropertyId', 'zoom', 'showToday'].includes(key)),
      'invalid_timeline',
      'Invalid timeline settings',
    )
    if (settings.datePropertyId !== null)
      dbAssert(
        activeProperty(state, settings.datePropertyId).type === 'date',
        'invalid_timeline',
        'Timeline requires a date property',
      )
  }
  if (c.chart !== undefined) {
    const chart = c.chart
    dbAssert(
      chart &&
        typeof chart === 'object' &&
        ['bar', 'line', 'donut', 'number'].includes(chart.chartType) &&
        ['count', 'sum', 'average', 'min', 'max'].includes(chart.aggregation) &&
        ['day', 'week', 'month', 'year'].includes(chart.dateGranularity) &&
        Object.keys(chart).every((key) =>
          [
            'chartType',
            'groupPropertyId',
            'metricPropertyId',
            'aggregation',
            'dateGranularity',
          ].includes(key),
        ),
      'invalid_chart',
      'Invalid chart settings',
    )
    if (chart.groupPropertyId !== null)
      dbAssert(
        ['title', 'text', 'number', 'checkbox', 'select', 'multi_select', 'date'].includes(
          activeProperty(state, chart.groupPropertyId).type,
        ),
        'invalid_chart',
        'Choose a groupable property',
      )
    if (chart.metricPropertyId !== null)
      dbAssert(
        activeProperty(state, chart.metricPropertyId).type === 'number',
        'invalid_chart',
        'Chart metrics require a number property',
      )
  }
  validatePresentation(state, view)
  validateFilter(state, c.filter)
  dbAssert(
    c.sorts.length <= DATABASE_LIMITS.properties &&
      new Set(c.sorts.map((s) => s.propertyId)).size === c.sorts.length,
    'invalid_sort',
    'Sort properties must be unique and bounded',
  )
  for (const s of c.sorts) {
    activeProperty(state, s.propertyId)
    dbAssert(
      s.direction === 'asc' || s.direction === 'desc',
      'invalid_sort',
      'Invalid sort direction',
    )
  }
  if (c.groupBy !== null) {
    const p = activeProperty(state, c.groupBy)
    dbAssert(
      ['select', 'multi_select', 'checkbox', 'text', 'title', 'date'].includes(p.type),
      'invalid_group',
      'Property cannot be grouped',
    )
  }
  dbAssert(
    view.layout !== 'board' || c.groupBy !== null,
    'group_required',
    'Board layout requires a grouping property',
  )
}
export function putView(state: DatabaseState, view: DatabaseView): DatabaseState {
  validateView(state, view)
  const existing = state.views.some((v) => v.id === view.id)
  dbAssert(
    existing || state.views.length < DATABASE_LIMITS.views,
    'view_limit',
    'View limit reached',
  )
  return {
    ...state,
    views: existing
      ? state.views.map((v) => (v.id === view.id ? structuredClone(view) : v))
      : [...state.views, structuredClone(view)],
  }
}
export function duplicateView(
  state: DatabaseState,
  sourceId: string,
  newId: string,
): DatabaseState {
  const source = state.views.find((v) => v.id === sourceId)
  dbAssert(source, 'view_not_found', 'View is unavailable')
  dbAssert(!state.views.some((v) => v.id === newId), 'duplicate_id', 'View id already exists')
  return putView(state, {
    ...structuredClone(source),
    id: newId,
    name: `${source.name} copy`,
    position: between(
      [...state.views].sort((a, b) => (a.position < b.position ? -1 : 1)).at(-1)?.position ?? null,
      null,
    ),
  })
}
export function deleteView(state: DatabaseState, id: string): DatabaseState {
  dbAssert(
    state.views.some((v) => v.id === id),
    'view_not_found',
    'View is unavailable',
  )
  dbAssert(state.views.length > 1, 'last_view', 'The last view cannot be deleted')
  const views = state.views.filter((v) => v.id !== id)
  return {
    ...state,
    views,
    defaultViewId: state.defaultViewId === id ? views[0].id : state.defaultViewId,
  }
}
export function convertView(
  state: DatabaseState,
  id: string,
  layout: DatabaseView['layout'],
  groupBy?: string,
): DatabaseState {
  const source = state.views.find((v) => v.id === id)
  dbAssert(source, 'view_not_found', 'View is unavailable')
  return putView(state, {
    ...source,
    layout,
    config: {
      ...structuredClone(source.config),
      groupBy: groupBy ?? source.config.groupBy,
      ...(['table', 'list'].includes(layout)
        ? {
            visiblePropertyIds: [
              ...new Set([
                state.properties.find((p) => p.type === 'title' && p.deletedAt === null)!.id,
                ...source.config.visiblePropertyIds,
              ]),
            ],
          }
        : {}),
      ...(layout === 'list' ? { list: source.config.list ?? defaultListPresentation(state) } : {}),
      ...(layout === 'table' ? { table: source.config.table ?? defaultTablePresentation() } : {}),
      ...(layout === 'timeline'
        ? {
            timeline: source.config.timeline ?? {
              datePropertyId: null,
              zoom: 'week' as const,
              showToday: true,
            },
          }
        : {}),
      ...(layout === 'chart'
        ? {
            chart: source.config.chart ?? {
              chartType: 'bar' as const,
              groupPropertyId: null,
              metricPropertyId: null,
              aggregation: 'count' as const,
              dateGranularity: 'month' as const,
            },
          }
        : {}),
      ...(layout === 'calendar'
        ? { calendar: source.config.calendar ?? { datePropertyId: null, mode: 'month' as const } }
        : {}),
    },
  })
}
