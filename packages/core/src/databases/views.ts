/**
 * View model and validation (DBS-002, DBS-030 to DBS-049).
 *
 * A view is its layout plus one config object. Configs store ids only: property ids, option ids,
 * operator ids. Validation runs on every save and every load, so a corrupt or hostile config can
 * never reach the query engine, and the same validator guards drafts (temporary local filters).
 */
import {
  validatePresentation,
  defaultListPresentation,
  defaultTablePresentation,
  defaultGalleryPresentation,
  defaultFeedPresentation,
  defaultFormPresentation,
} from './presentation'
import { between, isPosition } from '../blocks/order'
import { validateFilter } from './filters'
import { inferType, parseFormula } from './formula/index'
import { rollupResultType } from './rollup'
import { activeProperty, databaseId, databaseName, dbAssert } from './validation'
import {
  DATABASE_LIMITS,
  VIEW_LAYOUTS,
  type DatabaseProperty,
  type DatabaseState,
  type DatabaseView,
  type PropertyType,
  type ViewConfig,
} from './types'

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

/**
 * The property type a computed property behaves as for filtering and sorting. Formula results use
 * their inferred type (DBS-122 rule 1) and rollups use their aggregation's result type (DBS-121).
 */
export function computedResultTypes(state: DatabaseState): Record<string, PropertyType> {
  const out: Record<string, PropertyType> = {}
  for (const p of state.properties) {
    if (p.deletedAt !== null) continue
    if (p.type === 'formula') {
      const text = p.config.formula ?? ''
      if (!text.trim()) continue
      const formula = parseFormula(text)
      if (!formula.ok) continue
      const parsed = inferType(formula.formula.ast)
      if (parsed === 'number') out[p.id] = 'number'
      else if (parsed === 'text') out[p.id] = 'text'
      else if (parsed === 'date') out[p.id] = 'date'
      else if (parsed === 'boolean') out[p.id] = 'checkbox'
    } else if (p.type === 'rollup') out[p.id] = rollupResultType(p)
  }
  return out
}

export function validateView(state: DatabaseState, view: DatabaseView): void {
  databaseId(view.id)
  databaseName(view.name)
  dbAssert(
    (VIEW_LAYOUTS as readonly string[]).includes(view.layout),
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
  dbAssert(
    c.emptiesFirst === undefined || typeof c.emptiesFirst === 'boolean',
    'invalid_view',
    'Empty placement must be a boolean',
  )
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
  if (c.feed !== undefined && c.feed.datePropertyId !== null)
    dbAssert(
      ['date', 'created_time', 'edited_time'].includes(
        activeProperty(state, c.feed.datePropertyId).type,
      ),
      'invalid_feed',
      'A feed orders by a date property',
    )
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
        [
          'title',
          'text',
          'number',
          'checkbox',
          'select',
          'multi_select',
          'date',
          'relation',
        ].includes(activeProperty(state, chart.groupPropertyId).type),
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
  validateFilter(state, c.filter, computedResultTypes(state))
  dbAssert(c.sorts.length <= DATABASE_LIMITS.sorts, 'invalid_sort', 'A view holds at most 8 sorts')
  dbAssert(
    new Set(c.sorts.map((s) => s.propertyId)).size === c.sorts.length,
    'invalid_sort',
    'Sort properties must be unique',
  )
  for (const s of c.sorts) {
    activeProperty(state, s.propertyId)
    dbAssert(
      s.direction === 'asc' || s.direction === 'desc',
      'invalid_sort',
      'Invalid sort direction',
    )
    dbAssert(
      s.locale === undefined ||
        (typeof s.locale === 'string' && s.locale.length > 0 && s.locale.length <= 35),
      'invalid_sort',
      'Invalid sort locale',
    )
  }
  if (c.groupBy !== null) {
    const p = activeProperty(state, c.groupBy)
    dbAssert(
      ['select', 'multi_select', 'checkbox', 'text', 'title', 'date', 'relation'].includes(p.type),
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
/**
 * Adds the presentation a layout needs to a config, keeping anything already there. One helper so
 * a view created through the API and a view converted in the UI end up with the same defaults.
 */
export function layoutDefaults(
  state: DatabaseState,
  layout: DatabaseView['layout'],
  config: ViewConfig,
): ViewConfig {
  const next = structuredClone(config)
  if (['table', 'list', 'gallery', 'feed'].includes(layout)) {
    const title = state.properties.find((p) => p.type === 'title' && p.deletedAt === null)
    if (title) next.visiblePropertyIds = [...new Set([title.id, ...next.visiblePropertyIds])]
  }
  if (layout === 'list') next.list = next.list ?? defaultListPresentation(state)
  if (layout === 'table') next.table = next.table ?? defaultTablePresentation()
  if (layout === 'gallery') next.gallery = next.gallery ?? defaultGalleryPresentation(state)
  if (layout === 'feed') next.feed = next.feed ?? defaultFeedPresentation(state)
  if (layout === 'form') next.form = next.form ?? defaultFormPresentation(state)
  if (layout === 'timeline')
    next.timeline = next.timeline ?? { datePropertyId: null, zoom: 'week', showToday: true }
  if (layout === 'chart')
    next.chart = next.chart ?? {
      chartType: 'bar',
      groupPropertyId: null,
      metricPropertyId: null,
      aggregation: 'count',
      dateGranularity: 'month',
    }
  if (layout === 'calendar')
    next.calendar = next.calendar ?? { datePropertyId: null, mode: 'month' }
  return next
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
    config: layoutDefaults(state, layout, {
      ...source.config,
      groupBy: groupBy ?? source.config.groupBy,
    }),
  })
}

/** Property type used to pick a default sort for a layout that needs one. */
export function defaultSortProperty(state: DatabaseState): DatabaseProperty | undefined {
  return state.properties.find((p) => p.type === 'title' && p.deletedAt === null)
}
