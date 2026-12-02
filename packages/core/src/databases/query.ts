/**
 * Query engine (DBS-003, DBS-018).
 *
 * A deterministic in-memory baseline: validate, filter, sort, group, window. It does not claim SQL
 * pushdown or incremental work; what it does promise is that the same saved view returns the same
 * rows for the same data, clock and locale, and that computed cells (formulas, rollups) are
 * evaluated once per refresh and shared by filters, sorts, groups and cells.
 */
import { cellText, cellValue } from './properties'
import { dateGroup, emptyCell, matchesFilter } from './filters'
import { computeFormulaTable, type FormulaTable } from './formula-bridge'
import { computeRollupTable, localLookup, type RelatedLookup } from './rollup'
import { defaultSortContext, sortRows } from './sort'
import { activeProperty, dbAssert } from './validation'
import { validateView } from './views'
import {
  DATABASE_LIMITS,
  type CellValue,
  type DatabaseProperty,
  type DatabaseRow,
  type DatabaseState,
  type DatabaseView,
  type DateValue,
  type QueryResult,
} from './types'

export interface QueryOptions {
  locale?: string
  offset?: number
  limit?: number
  search?: string
  /** Evaluation instant for relative dates and formula `today()` (DBS-114). */
  now?: number
  /** IANA zone for day granularity. */
  timeZone?: string
  weekStart?: 'monday' | 'sunday' | 'saturday'
  /** Viewer id so a saved `me` operand resolves per viewer (DBS-118). */
  personId?: string | null
  /** Cross-database reads for relations and rollups. Defaults to this database only. */
  related?: RelatedLookup
  /**
   * Which rows this reader may open (PRM-036). Absent means all of them, which is the owner's read
   * and every local-first call that has no principal. A rollup over a withheld row comes back with
   * `partial` set and the reader's own value, never the owner's.
   */
  canRead?: (rowId: string) => boolean
}

/** A formula cell as a filterable and sortable value. */
export function formulaCellValue(cell: { ok: boolean; value?: unknown } | undefined): CellValue {
  if (!cell || !cell.ok) return null
  const value = cell.value as
    | number
    | string
    | boolean
    | { kind: 'date'; start: string; end?: string; hasTime: boolean }
    | { kind: 'list'; items: unknown[] }
    | null
  if (value === null || value === undefined) return null
  if (typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean')
    return value
  if ('kind' in value && value.kind === 'date')
    return { start: value.start, end: value.end, hasTime: value.hasTime }
  if ('kind' in value && value.kind === 'list') return value.items.map((item) => String(item))
  return null
}

/** Computed cells for one refresh: formulas first, then rollups that may read them. */
export interface ComputedCells {
  value(rowId: string, propertyId: string): CellValue | undefined
  error(rowId: string, propertyId: string): boolean
  /**
   * True when a rollup cell was computed over fewer rows than the owner would see (PRM-036 rule 2).
   * Carries no count of what was withheld.
   */
  partial(rowId: string, propertyId: string): boolean
  formulas: FormulaTable
}

export function computeCells(
  state: DatabaseState,
  rows: readonly DatabaseRow[],
  options: QueryOptions = {},
): ComputedCells {
  const formulas = computeFormulaTable(state, rows, {
    canRead: options.canRead,
    now: options.now,
    timeZone: options.timeZone,
    weekStart: options.weekStart,
    locale: options.locale,
  })
  const rollups = computeRollupTable(
    state,
    rows,
    options.related ?? localLookup(state),
    options.canRead ? { canRead: options.canRead } : undefined,
  )
  return {
    formulas,
    value(rowId, propertyId) {
      const rollup = rollups.values.get(`${rowId}:${propertyId}`)
      if (rollup !== undefined) return rollup
      if (rollups.errors.has(`${rowId}:${propertyId}`)) return null
      return formulaCellValue(formulas.get(rowId)?.[propertyId])
    },
    partial(rowId, propertyId) {
      return rollups.partials.get(`${rowId}:${propertyId}`) === true
    },
    error(rowId, propertyId) {
      if (rollups.errors.has(`${rowId}:${propertyId}`)) return true
      const cell = formulas.get(rowId)?.[propertyId]
      return !!cell && !cell.ok
    },
  }
}

/** The result type a computed property sorts as, for the sort engine (DBS-121, DBS-135). */
function computedResultType(
  property: DatabaseProperty,
): 'number' | 'text' | 'date' | 'boolean' | 'list' | null {
  if (property.type !== 'rollup') return null
  const aggregation = property.config.aggregation
  if (aggregation === 'earliest' || aggregation === 'latest') return 'date'
  if (aggregation === 'show_values') return 'list'
  return 'number'
}

export function queryDatabase(
  state: DatabaseState,
  view: DatabaseView,
  options: QueryOptions = {},
): QueryResult {
  validateView(state, view)
  const locale = options.locale ?? 'en',
    offset = options.offset ?? 0,
    limit = options.limit ?? 100
  dbAssert(
    Number.isSafeInteger(offset) &&
      offset >= 0 &&
      Number.isSafeInteger(limit) &&
      limit >= 1 &&
      limit <= DATABASE_LIMITS.queryLimit,
    'invalid_window',
    'Query needs a nonnegative offset and limit from 1 to 1000',
  )
  dbAssert(
    options.search === undefined ||
      (typeof options.search === 'string' && options.search.length <= 4096),
    'invalid_search',
    'Search must fit within 4096 characters',
  )
  const now = options.now ?? Date.now()
  const timeZone = options.timeZone ?? 'UTC'
  const weekStart = options.weekStart ?? 'monday'
  const active = state.rows.filter((r) => r.deletedAt === null)
  const cells = computeCells(state, active, options)
  const filterContext = {
    now,
    timeZone,
    weekStart,
    locale,
    personId: options.personId ?? null,
    computed: (rowId: string, propertyId: string) => cells.value(rowId, propertyId),
    computedError: (rowId: string, propertyId: string) => cells.error(rowId, propertyId),
  }
  const search = options.search?.normalize('NFC').toLocaleLowerCase(locale)
  const props = state.properties.filter((p) => p.deletedAt === null)
  const rows = active.filter(
    (r) =>
      matchesFilter(state, r, view.config.filter, filterContext) &&
      (!search ||
        props.some((p) =>
          cellText(r, p, locale).normalize('NFC').toLocaleLowerCase(locale).includes(search),
        )),
  )
  const feedDate = view.config.feed?.datePropertyId ?? null
  const sorts =
    view.config.sorts.length === 0 && view.layout === 'feed' && feedDate
      ? [
          {
            propertyId: feedDate,
            direction: (view.config.feed?.order === 'oldest' ? 'asc' : 'desc') as 'asc' | 'desc',
          },
        ]
      : view.config.sorts
  const sorted = sortRows(state, rows, sorts, {
    ...defaultSortContext(locale),
    timeZone,
    computed: (rowId, propertyId) => cells.value(rowId, propertyId),
    computedError: (rowId, propertyId) => cells.error(rowId, propertyId),
    resultType: (propertyId) => {
      const p = state.properties.find((prop) => prop.id === propertyId)
      return p ? computedResultType(p) : null
    },
    emptiesFirst: view.config.emptiesFirst === true,
  })
  const window = sorted.slice(offset, offset + limit),
    groups: QueryResult['groups'] = []
  if (view.config.groupBy !== null) {
    const p = activeProperty(state, view.config.groupBy)
    const buckets = new Map<string | null, { label: string; rowIds: string[] }>()
    const add = (key: string | null, label: string, row: DatabaseRow) => {
      const bucket = buckets.get(key) ?? { label, rowIds: [] }
      bucket.rowIds.push(row.id)
      buckets.set(key, bucket)
    }
    for (const row of window) {
      const value = cellValue(row, p)
      if (emptyCell(value)) add(null, 'No value', row)
      else if (p.type === 'multi_select')
        for (const id of value as string[])
          add(id, p.config.options?.find((o) => o.id === id)?.label ?? id, row)
      else if (p.type === 'relation') for (const id of value as string[]) add(id, id, row)
      else if (p.type === 'date') {
        const key = dateGroup(value as DateValue)
        add(key, key, row)
      } else add(String(value), cellText(row, p, locale), row)
    }
    const ordered = [...buckets].sort(([a], [b]) => {
      if (a === null) return b === null ? 0 : 1
      if (b === null) return -1
      if (p.type === 'select' || p.type === 'multi_select')
        return (
          (p.config.options?.findIndex((o) => o.id === a) ?? -1) -
          (p.config.options?.findIndex((o) => o.id === b) ?? -1)
        )
      return new Intl.Collator(locale, { numeric: true }).compare(a, b)
    })
    for (const [key, b] of ordered) groups.push({ key, ...b })
  }
  return {
    rows: window,
    groups,
    total: rows.length,
    nextOffset: offset + limit < rows.length ? offset + limit : null,
  }
}

/** Values a footer aggregate or a chart reads for one property across rows (DBS-050). */
export function columnValues(
  rows: readonly DatabaseRow[],
  property: DatabaseProperty,
  cells?: ComputedCells,
): CellValue[] {
  return rows.map((row) =>
    property.type === 'formula' || property.type === 'rollup'
      ? (cells?.value(row.id, property.id) ?? null)
      : cellValue(row, property),
  )
}
