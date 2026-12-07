import { assertFormulaSaveable, renameFormulaReferences } from './formula-bridge'
import { validateRollup, validateRollupAggregation } from './rollup'
import { between, compareSiblings, rebalancedPositions } from '../blocks/order'
import { propertySpec, validateCell } from './properties'
import { defaultViewConfig, validateView } from './views'
import {
  activeProperty,
  activeRow,
  databaseId,
  databaseName,
  databaseTime,
  dbAssert,
  monotonic,
  validateProperty,
  validateRow,
} from './validation'
import { validateDatabase } from './integrity'
import {
  DATABASE_LIMITS,
  type CellValue,
  type DatabaseProperty,
  type DatabaseRow,
  type DatabaseState,
  type PropertyConfig,
  type PropertyType,
} from './types'

/** Pure state changes return new objects; page creation/trash is an adapter responsibility. */
export function createDatabase(input: {
  id: string
  workspaceId: string
  pageId: string
  title: string
  titlePropertyId: string
  viewId: string
}): DatabaseState {
  const property: DatabaseProperty = {
    id: input.titlePropertyId,
    name: 'Title',
    type: 'title',
    config: {},
    position: between(null, null),
    deletedAt: null,
  }
  const state: DatabaseState = {
    id: input.id,
    workspaceId: input.workspaceId,
    pageId: input.pageId,
    title: input.title,
    defaultViewId: input.viewId,
    properties: [property],
    rows: [],
    views: [
      {
        id: input.viewId,
        name: 'Table',
        layout: 'table',
        position: between(null, null),
        config: defaultViewConfig([property.id]),
      },
    ],
  }
  validateDatabase(state)
  state.views.forEach((v) => validateView(state, v))
  return state
}
export function addProperty(
  state: DatabaseState,
  input: { id: string; name: string; type: PropertyType; config?: PropertyConfig },
): DatabaseState {
  dbAssert(
    state.properties.filter((p) => p.deletedAt === null).length < DATABASE_LIMITS.properties,
    'property_limit',
    'Property limit reached',
  )
  dbAssert(
    !state.properties.some((p) => p.id === input.id),
    'duplicate_id',
    'Property id already exists',
  )
  dbAssert(input.type !== 'title', 'title_invariant', 'A database already has a title property')
  const active = state.properties
    .filter((p) => p.deletedAt === null)
    .sort((a, b) =>
      a.position < b.position ? -1 : a.position > b.position ? 1 : a.id.localeCompare(b.id),
    )
  const property: DatabaseProperty = {
    ...input,
    config: structuredClone(
      input.config ??
        (['select', 'multi_select'].includes(input.type)
          ? { options: [] }
          : input.type === 'formula'
            ? { formula: '' }
            : input.type === 'relation'
              ? { relationId: '', cardinality: 'many' as const }
              : input.type === 'rollup'
                ? { relationId: '', aggregation: 'count_all' as const }
                : {}),
    ),
    deletedAt: null,
    position: between(active.at(-1)?.position ?? null, null),
  }
  validateProperty(property)
  if (property.type === 'rollup')
    validateRollup({ ...state, properties: [...state.properties, property] }, property)
  if (property.type === 'rollup')
    validateRollupAggregation({ ...state, properties: [...state.properties, property] }, property)
  assertFormulaSaveable([...state.properties, property])
  return {
    ...state,
    properties: [...state.properties, property],
    views: state.views.map((v) =>
      v.config.showNewProperties
        ? {
            ...v,
            config: {
              ...v.config,
              visiblePropertyIds: [...v.config.visiblePropertyIds, property.id],
            },
          }
        : v,
    ),
  }
}
export function renameProperty(state: DatabaseState, id: string, name: string): DatabaseState {
  const before = activeProperty(state, id)
  databaseName(name)
  return {
    ...state,
    properties: renameFormulaReferences(
      state.properties.map((p) => (p.id === id ? { ...p, name } : p)),
      before.name,
      name,
    ),
  }
}
export function reorderProperties(state: DatabaseState, ids: string[]): DatabaseState {
  const active = state.properties.filter((p) => p.deletedAt === null)
  dbAssert(
    ids.length === active.length &&
      new Set(ids).size === ids.length &&
      ids.every((id) => active.some((p) => p.id === id)),
    'invalid_order',
    'Order must contain every active property exactly once',
  )
  const positions = rebalancedPositions(ids.length)
  const order = new Map(ids.map((id, i) => [id, positions[i]]))
  return {
    ...state,
    properties: state.properties.map((p) =>
      order.has(p.id) ? { ...p, position: order.get(p.id)! } : p,
    ),
  }
}
/** Cells stay intact on property deletion. View references must be cleared explicitly first. */
export function trashProperty(state: DatabaseState, id: string, now: number): DatabaseState {
  const p = activeProperty(state, id)
  databaseTime(now)
  dbAssert(p.type !== 'title', 'title_invariant', 'The title property cannot be deleted')
  function used(f: import('./types').Filter): boolean {
    return 'op' in f ? f.items.some(used) : f.propertyId === id
  }
  dbAssert(
    !state.views.some(
      (v) =>
        v.config.groupBy === id ||
        v.config.sorts.some((s) => s.propertyId === id) ||
        used(v.config.filter),
    ),
    'property_in_use',
    'Remove property filters, sorts and grouping before deleting it',
  )
  return {
    ...state,
    properties: state.properties.map((p) => (p.id === id ? { ...p, deletedAt: now } : p)),
    views: state.views.map((v) => ({
      ...v,
      config: {
        ...v.config,
        visiblePropertyIds: v.config.visiblePropertyIds.filter((x) => x !== id),
        ...(v.config.list
          ? {
              list: {
                ...v.config.list,
                showPropertyIds: v.config.list.showPropertyIds.filter((x) => x !== id),
              },
            }
          : {}),
        ...(v.config.table
          ? {
              table: {
                ...v.config.table,
                pinnedPropertyIds: v.config.table.pinnedPropertyIds.filter((x) => x !== id),
                columnWidths: Object.fromEntries(
                  Object.entries(v.config.table.columnWidths).filter(([key]) => key !== id),
                ),
              },
            }
          : {}),
        ...(v.config.timeline?.datePropertyId === id
          ? { timeline: { ...v.config.timeline, datePropertyId: null } }
          : {}),
        ...(v.config.chart
          ? {
              chart: {
                ...v.config.chart,
                groupPropertyId:
                  v.config.chart.groupPropertyId === id ? null : v.config.chart.groupPropertyId,
                metricPropertyId:
                  v.config.chart.metricPropertyId === id ? null : v.config.chart.metricPropertyId,
              },
            }
          : {}),
        ...(v.config.calendar?.datePropertyId === id
          ? { calendar: { ...v.config.calendar, datePropertyId: null } }
          : {}),
      },
    })),
  }
}
export function restoreProperty(state: DatabaseState, id: string): DatabaseState {
  const p = state.properties.find((p) => p.id === id && p.deletedAt !== null)
  dbAssert(p, 'property_not_found', 'Deleted property is unavailable')
  dbAssert(
    state.properties.filter((p) => p.deletedAt === null).length < DATABASE_LIMITS.properties,
    'property_limit',
    'Property limit reached',
  )
  return {
    ...state,
    properties: state.properties.map((p) => (p.id === id ? { ...p, deletedAt: null } : p)),
    views: state.views.map((v) =>
      v.config.showNewProperties
        ? {
            ...v,
            config: { ...v.config, visiblePropertyIds: [...v.config.visiblePropertyIds, id] },
          }
        : v,
    ),
  }
}
/**
 * PGS-004 rule 6, the row-limit half: a trashed row does not count toward the limit, and anything
 * that brings a row back - a single restore, a bulk restore, an undo of a trash - re-checks it.
 * `adding` is how many rows the caller is about to make live.
 */
export function assertRowRoom(state: DatabaseState, adding = 1): void {
  dbAssert(
    state.rows.filter((r) => r.deletedAt === null).length + adding <= DATABASE_LIMITS.rows,
    'row_limit',
    'Row limit reached',
  )
}

export function addRow(
  state: DatabaseState,
  input: { id: string; pageId: string; title?: string; values?: Record<string, CellValue> },
  now: number,
): DatabaseState {
  databaseTime(now)
  databaseId(input.id)
  databaseId(input.pageId)
  dbAssert(
    !state.rows.some((r) => r.id === input.id || r.pageId === input.pageId),
    'duplicate_id',
    'Row or row page already exists',
  )
  assertRowRoom(state)
  const rows = [...state.rows].sort(compareSiblings)
  const row: DatabaseRow = {
    id: input.id,
    pageId: input.pageId,
    title: input.title ?? '',
    values: structuredClone(input.values ?? {}),
    position: between(rows.at(-1)?.position ?? null, null),
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }
  for (const id of Object.keys(row.values)) activeProperty(state, id)
  validateRow(row, state.properties)
  return { ...state, rows: [...state.rows, row] }
}
export function setCell(
  state: DatabaseState,
  rowId: string,
  propertyId: string,
  value: CellValue,
  now: number,
): DatabaseState {
  const row = activeRow(state, rowId),
    p = activeProperty(state, propertyId)
  monotonic(now, row)
  dbAssert(!propertySpec(p.type).computed, 'computed_write', 'Computed properties cannot be edited')
  validateCell(p, value)
  const changed =
    p.type === 'title'
      ? { ...row, title: value as string, updatedAt: now }
      : { ...row, values: { ...row.values, [p.id]: structuredClone(value) }, updatedAt: now }
  return { ...state, rows: state.rows.map((r) => (r.id === rowId ? changed : r)) }
}
export function setRowDeleted(
  state: DatabaseState,
  id: string,
  deleted: boolean,
  now: number,
): DatabaseState {
  const row = state.rows.find((r) => r.id === id)
  dbAssert(row, 'row_not_found', 'Row is unavailable')
  monotonic(now, row)
  if ((row.deletedAt !== null) === deleted) return state
  if (!deleted) assertRowRoom(state)
  return {
    ...state,
    rows: state.rows.map((r) =>
      r.id === id ? { ...r, deletedAt: deleted ? now : null, updatedAt: now } : r,
    ),
  }
}
/** Select labels/colors may change without row writes, but referenced option ids cannot disappear. */
export function configureProperty(
  state: DatabaseState,
  id: string,
  config: PropertyConfig,
): DatabaseState {
  const p = activeProperty(state, id),
    changed = { ...p, config: structuredClone(config) }
  validateProperty(changed)
  if (changed.type === 'rollup')
    validateRollupAggregation(
      { ...state, properties: state.properties.map((p) => (p.id === id ? changed : p)) },
      changed,
    )
  assertFormulaSaveable(state.properties.map((p) => (p.id === id ? changed : p)))
  for (const row of state.rows)
    if (Object.hasOwn(row.values, id)) validateCell(changed, row.values[id])
  return { ...state, properties: state.properties.map((p) => (p.id === id ? changed : p)) }
}
