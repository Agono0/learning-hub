import { cellValue, propertySpec, validateCell } from './properties'
import { activeProperty, dbAssert } from './validation'
import {
  DATABASE_LIMITS,
  type CellValue,
  type DatabaseRow,
  type DatabaseState,
  type DateValue,
  type Filter,
} from './types'

export function emptyCell(value: CellValue): boolean {
  return value === null || value === '' || (Array.isArray(value) && value.length === 0)
}
function ordered(value: CellValue): string | number | boolean | null {
  if (value && typeof value === 'object' && !Array.isArray(value))
    return value.hasTime ? Date.parse(value.start) : value.start
  if (Array.isArray(value)) return value.join('\u0000')
  return value
}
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
export function validateFilter(state: DatabaseState, filter: Filter): void {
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
    dbAssert(
      propertySpec(p.type).operators.includes(f.operator),
      'invalid_operator',
      'Filter operator is incompatible with property type',
    )
    if (f.operator === 'empty' || f.operator === 'not_empty') return
    dbAssert(f.value !== undefined, 'invalid_filter', 'Filter value is required')
    validateCell(p, f.value)
  }
  visit(filter, 0)
}
/** Caller validates the query before evaluating rows; no expression code is executed. */
export function matchesFilter(
  state: DatabaseState,
  row: DatabaseRow,
  filter: Filter,
  locale = 'en',
): boolean {
  if ('op' in filter)
    return filter.op === 'and'
      ? filter.items.every((f) => matchesFilter(state, row, f, locale))
      : filter.items.some((f) => matchesFilter(state, row, f, locale))
  const p = activeProperty(state, filter.propertyId),
    value = cellValue(row, p),
    target = filter.value ?? null
  const op = filter.operator
  if (op === 'empty') return emptyCell(value)
  if (op === 'not_empty') return !emptyCell(value)
  if (op === 'any' || op === 'all') {
    const ids = Array.isArray(value) ? value : [],
      expected = Array.isArray(target) ? target : []
    return op === 'any'
      ? expected.some((id) => ids.includes(id))
      : expected.every((id) => ids.includes(id))
  }
  if (op === 'not_contains' && Array.isArray(value))
    return !(Array.isArray(target) ? target : [target]).some((id) => value.includes(String(id)))
  if (['contains', 'not_contains', 'starts_with', 'ends_with'].includes(op)) {
    const s = String(value ?? '')
        .normalize('NFC')
        .toLocaleLowerCase(locale),
      term = String(target ?? '')
        .normalize('NFC')
        .toLocaleLowerCase(locale)
    return op === 'contains'
      ? s.includes(term)
      : op === 'not_contains'
        ? !s.includes(term)
        : op === 'starts_with'
          ? s.startsWith(term)
          : s.endsWith(term)
  }
  // Missing cells never satisfy ordered comparisons. Equality can explicitly match null.
  if (op === 'eq' || op === 'neq') {
    const equal =
      value === null || target === null
        ? value === target
        : compareValues(value, target, new Intl.Collator(locale, { sensitivity: 'variant' })) === 0
    return op === 'eq' ? equal : !equal
  }
  if (emptyCell(value) || emptyCell(target)) return false
  const delta = compareValues(value, target, new Intl.Collator(locale))
  return op === 'gt' ? delta > 0 : op === 'gte' ? delta >= 0 : op === 'lt' ? delta < 0 : delta <= 0
}
export function dateGroup(value: DateValue): string {
  return value.start.slice(0, 10)
}
