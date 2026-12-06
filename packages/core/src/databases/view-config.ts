/**
 * View config validation and repair on load (DBS-278).
 *
 * Every stored view config is read through `loadViewConfig` before anything renders, in core so the
 * web app, the mobile client and the API agree (rule 3). Repairable problems self-heal and are
 * reported as repairs: a clause, sort or group that names a property the database no longer has, or
 * an operator the property's type cannot take, is dropped rather than rendered as a broken control.
 * A config that cannot be read at all falls back to the default grid with all rows and keeps the
 * raw value, so support can look at what was stored (rule 2).
 *
 * Forward compatibility (rule 1): fields this version does not know are preserved untouched. They
 * are collected into `extra` on load and written back by `saveViewConfig`, so a newer app's field
 * survives a round trip through an older one.
 */
import { defaultViewConfig } from './views'
import { canonicalOperator, operatorFits } from './operators'
import {
  DATE_GROUP_MODES,
  VIEW_LAYOUTS,
  type DatabaseState,
  type DateGroupMode,
  type FilterCondition,
  type FilterGroup,
  type Sort,
  type ViewConfig,
  type ViewLayout,
} from './types'

export type ViewRepairKind =
  'dropped_clause' | 'dropped_sort' | 'dropped_visible_property' | 'cleared_group' | 'reset_layout'

export interface ViewRepair {
  kind: ViewRepairKind
  propertyId?: string
  detail?: string
}

export interface LoadedViewConfig {
  config: ViewConfig
  layout: ViewLayout
  repairs: ViewRepair[]
  /** True when the stored config could not be read and the default was substituted (rule 2). */
  reset: boolean
  /** The value as stored, kept only when `reset` is true so the UI can offer it for support. */
  raw: unknown
  /** Fields this version does not know, to be written back on save (rule 1). */
  extra: Record<string, unknown>
}

const KNOWN_KEYS = new Set<string>([
  'version',
  'visiblePropertyIds',
  'filter',
  'sorts',
  'groupBy',
  'showNewProperties',
  'emptiesFirst',
  'table',
  'list',
  'gallery',
  'feed',
  'form',
  'chart',
  'timeline',
  'calendar',
])

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** A property the database still has, or null when the reference is dangling. */
function liveProperty(state: DatabaseState, id: unknown) {
  if (typeof id !== 'string') return null
  const property = state.properties.find((p) => p.id === id)
  return property && property.deletedAt === null ? property : null
}

function repairFilter(
  state: DatabaseState,
  group: unknown,
  repairs: ViewRepair[],
): FilterGroup | null {
  if (!isObject(group)) return null
  const op = group.op === 'or' ? 'or' : 'and'
  const items: (FilterCondition | FilterGroup)[] = []
  const source = Array.isArray(group.items) ? group.items : []
  for (const item of source) {
    if (isObject(item) && 'items' in item) {
      const nested = repairFilter(state, item, repairs)
      if (nested) items.push(nested)
      continue
    }
    if (!isObject(item)) continue
    const propertyId = typeof item.propertyId === 'string' ? item.propertyId : ''
    const property = liveProperty(state, propertyId)
    if (!property) {
      repairs.push({ kind: 'dropped_clause', propertyId, detail: 'missing_property' })
      continue
    }
    const operator = typeof item.operator === 'string' ? item.operator : ''
    if (!operatorFits(property.type, canonicalOperator(property.type, operator as never))) {
      repairs.push({ kind: 'dropped_clause', propertyId, detail: `unknown_operator:${operator}` })
      continue
    }
    items.push(item as unknown as FilterCondition)
  }
  return { op, items }
}

/**
 * Reads a stored view: the layout, the config, what was repaired, and the unknown fields to keep.
 * Never throws on bad input; a config that cannot be read comes back as a reset.
 */
export function loadViewConfig(
  state: DatabaseState,
  view: { layout?: unknown; config?: unknown },
): LoadedViewConfig {
  const raw = view.config
  const propertyIds = state.properties.filter((p) => p.deletedAt === null).map((p) => p.id)
  const reset: LoadedViewConfig = {
    config: defaultViewConfig(propertyIds),
    layout: 'table',
    repairs: [],
    reset: true,
    raw,
    extra: {},
  }
  if (!isObject(raw) || raw.version !== 1) return reset
  if (
    !Array.isArray(raw.visiblePropertyIds) ||
    !Array.isArray(raw.sorts) ||
    typeof raw.showNewProperties !== 'boolean'
  )
    return reset

  const repairs: ViewRepair[] = []
  const extra: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(raw)) if (!KNOWN_KEYS.has(key)) extra[key] = value

  const visiblePropertyIds: string[] = []
  for (const id of raw.visiblePropertyIds) {
    if (!liveProperty(state, id)) {
      repairs.push({ kind: 'dropped_visible_property', propertyId: String(id) })
      continue
    }
    if (!visiblePropertyIds.includes(id as string)) visiblePropertyIds.push(id as string)
  }

  const sorts: Sort[] = []
  for (const sort of raw.sorts) {
    if (!isObject(sort)) continue
    const property = liveProperty(state, sort.propertyId)
    if (!property) {
      repairs.push({ kind: 'dropped_sort', propertyId: String(sort.propertyId) })
      continue
    }
    if (sort.direction !== 'asc' && sort.direction !== 'desc') {
      repairs.push({
        kind: 'dropped_sort',
        propertyId: String(sort.propertyId),
        detail: 'direction',
      })
      continue
    }
    sorts.push(sort as unknown as Sort)
  }

  const filter = repairFilter(state, raw.filter, repairs) ?? { op: 'and', items: [] }

  let groupBy: string | null = null
  if (raw.groupBy !== null && raw.groupBy !== undefined) {
    if (liveProperty(state, raw.groupBy)) groupBy = raw.groupBy as string
    else repairs.push({ kind: 'cleared_group', propertyId: String(raw.groupBy) })
  }

  // A granularity the engine does not know is a reset, not a crash: the view falls back to day
  // buckets and the editor can show that it did (DBS-142 rule 1).
  const groupDateMode =
    typeof raw.groupDateMode === 'string' &&
    (DATE_GROUP_MODES as readonly string[]).includes(raw.groupDateMode)
      ? (raw.groupDateMode as DateGroupMode)
      : 'day'

  // Collapse state survives a reload (DBS-148). Anything that is not a string key is dropped
  // rather than kept as a key no group can match.
  const collapsedGroups = Array.isArray(raw.collapsedGroups)
    ? [...new Set(raw.collapsedGroups.filter((key): key is string => typeof key === 'string'))]
    : []

  const layout =
    typeof view.layout === 'string' && (VIEW_LAYOUTS as readonly string[]).includes(view.layout)
      ? (view.layout as ViewLayout)
      : 'table'
  if (layout !== view.layout) repairs.push({ kind: 'reset_layout', detail: String(view.layout) })

  const config: ViewConfig = {
    ...(raw as unknown as ViewConfig),
    version: 1,
    visiblePropertyIds,
    filter,
    sorts,
    groupBy,
    groupDateMode,
    collapsedGroups,
    showNewProperties: raw.showNewProperties,
  }
  return { config, layout, repairs, reset: false, raw: undefined, extra }
}

/**
 * The stored form of a config: this version's fields plus any unknown fields that came with the
 * stored config, so an older client never deletes a newer client's setting (rule 1).
 */
export function saveViewConfig(
  config: ViewConfig,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return { ...extra, ...(config as unknown as Record<string, unknown>) }
}
