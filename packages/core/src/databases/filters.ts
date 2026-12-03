/**
 * Filter evaluation for a database view (DBS-031, DBS-003).
 *
 * The operator registry in ./operators owns what each operator means; this module owns the tree:
 * nested AND/OR groups, the depth and count budgets, and reading a property's cell value for a
 * row. Formula and rollup cells are computed on read, so their values arrive through the filter
 * context and never from storage.
 */
import { cellValue } from './properties'
import { activeProperty, dbAssert } from './validation'
import {
  canonicalOperator,
  defaultFilterContext,
  matchClause,
  validateClause,
  type FilterContext,
} from './operators'
import {
  DATABASE_LIMITS,
  type CellValue,
  type DatabaseProperty,
  type DatabaseRow,
  type DatabaseState,
  type DateValue,
  type Filter,
} from './types'

export type { FilterContext } from './operators'
export {
  allOperators,
  canonicalOperator,
  defaultFilterContext,
  isEmptyValue,
  isJunkValue,
  localDay,
  matchClause,
  normalizeAr,
  normalizeText,
  operatorFits,
  operatorSpec,
  operatorsFor,
  todayIn,
  validateClause,
} from './operators'

/** True when a cell holds nothing: null, '', an empty list or whitespace-only text. */
export function emptyCell(value: CellValue): boolean {
  if (value === null || value === undefined) return true
  if (typeof value === 'string') return value.trim() === ''
  return Array.isArray(value) && value.length === 0
}

function ordered(value: CellValue): string | number | boolean | null {
  if (value && typeof value === 'object' && !Array.isArray(value))
    return value.hasTime ? Date.parse(value.start) : value.start
  if (Array.isArray(value)) return value.join('\u0000')
  return value
}

/** Ordering used by filters and by the sort engine: empty sorts last, then by type. */
export function compareValues(a: CellValue, b: CellValue, collator: Intl.Collator): number {
  if (emptyCell(a)) return emptyCell(b) ? 0 : 1
  if (emptyCell(b)) return -1
  const left = ordered(a),
    right = ordered(b)
  if (typeof left === 'string' && typeof right === 'string') return collator.compare(left, right)
  if (typeof left === 'number' && typeof right === 'number') return left - right
  if (typeof left === 'boolean' && typeof right === 'boolean') return Number(left) - Number(right)
  return collator.compare(String(left), String(right))
}

/**
 * Validates a filter tree against the database. `resultTypes` maps a computed property id to the
 * property type its result behaves as, so a formula or rollup filter is checked against the
 * operator family that can actually match it (DBS-121, DBS-122).
 */
export function validateFilter(
  state: DatabaseState,
  filter: Filter,
  resultTypes: Record<string, DatabaseProperty['type']> = {},
): void {
  let count = 0
  function visit(f: Filter, depth: number): void {
    dbAssert(f && typeof f === 'object', 'invalid_filter', 'Invalid filter')
    dbAssert(
      depth <= DATABASE_LIMITS.filterDepth && ++count <= DATABASE_LIMITS.filterConditions,
      'filter_limit',
      'Filter nesting or condition limit reached',
    )
    if ('op' in f) {
      dbAssert(
        (f.op === 'and' || f.op === 'or') && Array.isArray(f.items),
        'invalid_filter',
        'Invalid filter group',
      )
      f.items.forEach((child) => visit(child, depth + 1))
      return
    }
    const p = activeProperty(state, f.propertyId)
    validateClause(p, f, resultTypes[p.id])
  }
  visit(filter, 0)
}

/** The value a filter compares for one row. Computed cells come from the context. */
export function filterCellValue(
  row: DatabaseRow,
  property: DatabaseProperty,
  ctx: FilterContext,
): CellValue {
  if (property.type === 'formula' || property.type === 'rollup')
    return ctx.computed?.(row.id, property.id) ?? null
  return cellValue(row, property)
}

/**
 * Matches one row against a filter tree. Callers validate the tree first; this never throws for
 * a well-formed filter and never executes expression text.
 */
export function matchesFilter(
  state: DatabaseState,
  row: DatabaseRow,
  filter: Filter,
  ctx: FilterContext | string = defaultFilterContext(),
): boolean {
  const context: FilterContext =
    typeof ctx === 'string' ? { ...defaultFilterContext(), locale: ctx } : ctx
  if ('op' in filter)
    return filter.op === 'and'
      ? filter.items.every((f) => matchesFilter(state, row, f, context))
      : filter.items.some((f) => matchesFilter(state, row, f, context))
  const p = activeProperty(state, filter.propertyId)
  const operator = canonicalOperator(p.type, filter.operator)
  if (operator === 'formula.has_error') return context.computedError?.(row.id, p.id) === true
  // An erroring formula is empty for every value operator and matches no comparison (DBS-122).
  if ((p.type === 'formula' || p.type === 'rollup') && context.computedError?.(row.id, p.id))
    return operator === 'formula.is_empty'
  return matchClause(p, filterCellValue(row, p, context), filter, context)
}

/** Day key a date cell groups by; range cells group by their start day. */
export function dateGroup(value: DateValue): string {
  return value.start.slice(0, 10)
}
