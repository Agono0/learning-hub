/**
 * Aggregation library (DBS-050, DBS-150 to DBS-160).
 *
 * One implementation serves column footers, rollups, group headers and charts, so a sum means the
 * same thing everywhere. Rules that the spec pins and this module keeps:
 * - a rollup over zero related rows is empty, except `count_all`, where 0 references is the answer;
 * - empty cells are skipped, never treated as zero, so `sum` of nothing is empty while `sum` of a
 *   real 0 is 0;
 * - junk values (wrong type from an import) are skipped and reported through `bad` so the caller
 *   can raise the data-issue badge;
 * - percent aggregations divide by the resolvable row count, and return empty rather than 0 when
 *   that count is 0.
 */
import { isEmptyValue, normalizeText } from './operators'
import type { CellValue, DatabaseProperty, DateValue, RollupAggregation } from './types'

export interface AggregateResult {
  /** The computed value; null means empty, which is not the same as zero. */
  value: CellValue
  /** Number of input values skipped because they did not fit the property type. */
  bad: number
  /** Error states are values in a cell, never exceptions (DBS-061). */
  error?: string
}

function numeric(value: CellValue): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function isDate(value: CellValue): value is DateValue {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && 'start' in value
}

function sortedNumbers(values: readonly CellValue[]): { numbers: number[]; bad: number } {
  const numbers: number[] = []
  let bad = 0
  for (const value of values) {
    if (value === null || value === undefined || value === '') continue
    const n = numeric(value)
    if (n === null) bad += 1
    else numbers.push(n)
  }
  return { numbers, bad }
}

function uniqueKey(property: DatabaseProperty | undefined, value: CellValue): string {
  if (typeof value === 'string')
    return `${property?.type === 'text' || property?.type === 'title' ? 'text' : 'id'}:${normalizeText(value)}`
  if (typeof value === 'number') return `n:${value}`
  if (typeof value === 'boolean') return `b:${value}`
  if (isDate(value)) return `d:${Date.parse(value.start)}`
  if (Array.isArray(value)) return `l:${value.join('\u0000')}`
  return `x:${String(value)}`
}

function flatten(
  property: DatabaseProperty | undefined,
  values: readonly CellValue[],
): CellValue[] {
  const multi = property?.type === 'multi_select' || property?.type === 'relation'
  if (!multi) return [...values]
  const out: CellValue[] = []
  for (const value of values) if (Array.isArray(value)) out.push(...value)
  return out
}

function mean(numbers: readonly number[]): number | null {
  if (!numbers.length) return null
  return numbers.reduce((sum, n) => sum + n, 0) / numbers.length
}

function median(numbers: readonly number[]): number | null {
  if (!numbers.length) return null
  const sorted = [...numbers].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2
}

function percent(part: number, whole: number): number | null {
  return whole === 0 ? null : (part / whole) * 100
}

/**
 * Applies one aggregation to a set of cell values. `rows` is the number of related rows, which
 * differs from `values.length` only for dangling references the caller already removed.
 */
export function aggregate(
  kind: RollupAggregation,
  values: readonly CellValue[],
  options: { property?: DatabaseProperty; rows?: number } = {},
): AggregateResult {
  const property = options.property
  const rows = options.rows ?? values.length
  const isMulti = property?.type === 'multi_select' || property?.type === 'relation'
  const emptyOf = (value: CellValue) => (property ? isEmptyValue(property, value) : value === null)
  const present = values.filter((value) => !emptyOf(value))
  const junk = values.filter((value) => !emptyOf(value) && isJunk(property, value))
  const good = present.filter((value) => !junk.includes(value))
  switch (kind) {
    case 'count_all':
      // Zero references is itself the answer, so this count returns 0 where others return empty.
      return { value: rows, bad: 0 }
    case 'count_values':
      return { value: good.length, bad: junk.length }
    case 'count_empty':
      return { value: values.filter((value) => emptyOf(value)).length, bad: 0 }
    case 'count_not_empty':
      return { value: good.length, bad: junk.length }
    case 'count_unique': {
      const seen = new Set<string>()
      for (const value of flatten(property, good)) seen.add(uniqueKey(property, value))
      return { value: rows === 0 ? null : seen.size, bad: junk.length }
    }
    case 'percent_empty':
      return { value: percent(values.filter((value) => emptyOf(value)).length, rows), bad: 0 }
    case 'percent_not_empty':
      return { value: percent(good.length, rows), bad: junk.length }
    case 'sum': {
      const { numbers, bad } = sortedNumbers(good)
      if (!numbers.length) return { value: null, bad }
      return { value: numbers.reduce((sum, n) => sum + n, 0), bad }
    }
    case 'mean': {
      const { numbers, bad } = sortedNumbers(good)
      return { value: mean(numbers), bad }
    }
    case 'median': {
      const { numbers, bad } = sortedNumbers(good)
      return { value: median(numbers), bad }
    }
    case 'min':
    case 'max': {
      const { numbers, bad } = sortedNumbers(good)
      if (!numbers.length) return { value: null, bad }
      return { value: kind === 'min' ? Math.min(...numbers) : Math.max(...numbers), bad }
    }
    case 'range': {
      const { numbers, bad } = sortedNumbers(good)
      if (!numbers.length) return { value: null, bad }
      return { value: Math.max(...numbers) - Math.min(...numbers), bad }
    }
    case 'earliest':
    case 'latest': {
      const dated = good.filter(isDate)
      if (!dated.length) return { value: null, bad: good.length - dated.length }
      const sorted = [...dated].sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
      return {
        value: kind === 'earliest' ? sorted[0]! : sorted[sorted.length - 1]!,
        bad: good.length - dated.length,
      }
    }
    case 'percent_checked': {
      const booleans = good.filter((value) => typeof value === 'boolean')
      const checked = booleans.filter((value) => value === true).length
      return {
        value: percent(checked, booleans.length),
        bad: good.length - booleans.length,
      }
    }
    case 'show_values': {
      // A list-valued aggregation is display-only; the caller renders it, never sorts by it.
      const out = flatten(property, good).map((value) => String(value))
      return { value: out.length ? out : null, bad: junk.length }
    }
    default:
      // An aggregation this build does not know reads as inert rather than as an error, so a
      // stored config keeps loading and shows an empty cell instead of a failure.
      return { value: null, bad: 0 }
  }
}

function isJunk(property: DatabaseProperty | undefined, value: CellValue): boolean {
  if (!property) return false
  switch (property.type) {
    case 'number':
      return numeric(value) === null
    case 'date':
      return !isDate(value)
    case 'checkbox':
      return typeof value !== 'boolean'
    default:
      return false
  }
}

/** Aggregations that make sense for a property type, in menu order (DBS-050 rule 2). */
export function aggregationsFor(type: DatabaseProperty['type'] | undefined): RollupAggregation[] {
  switch (type) {
    case 'number':
      return [
        'count_all',
        'count_values',
        'sum',
        'mean',
        'median',
        'min',
        'max',
        'range',
        'count_unique',
      ]
    case 'date':
      return ['count_all', 'count_values', 'earliest', 'latest', 'count_unique']
    case 'checkbox':
      return ['count_all', 'count_values', 'percent_checked']
    case 'select':
    case 'multi_select':
      return ['count_all', 'count_values', 'count_unique', 'count_empty', 'percent_not_empty']
    default:
      return [
        'count_all',
        'count_values',
        'count_unique',
        'count_empty',
        'percent_not_empty',
        'show_values',
      ]
  }
}
