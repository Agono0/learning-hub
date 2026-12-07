/**
 * Sort engine for a database view (DBS-130 to DBS-139).
 *
 * Each property type has one defined order, so the sort menu never silently disables a property:
 * text collates with the locale (numeric collation on), numbers compare as stored, dates compare
 * as instants, selects follow their option order, checkboxes put unchecked first, relations order
 * by reference count, and computed cells order by their result type. Empty cells go last in both
 * directions unless the view sets `emptiesFirst` (DBS-138), and row position is the final
 * tie-break so an order is always stable and reproducible.
 */
import { cellValue } from './properties'
import { compareValues, emptyCell } from './filters'
import { activeProperty, dbAssert } from './validation'
import {
  DatabaseError,
  DATABASE_LIMITS,
  type CellValue,
  type DatabaseProperty,
  type DatabaseRow,
  type DatabaseState,
  type DateValue,
  type Sort,
} from './types'

export interface SortContext {
  locale: string
  timeZone: string
  /** Computed values for formula and rollup properties, keyed `rowId:propertyId`. */
  computed?: (rowId: string, propertyId: string) => CellValue | undefined
  /** True when the computed cell is an error; an error sorts with empties (DBS-138 rule 3). */
  computedError?: (rowId: string, propertyId: string) => boolean
  /** Result type of a computed property, so its values compare the way they read. */
  resultType?: (propertyId: string) => 'number' | 'text' | 'date' | 'boolean' | 'list' | null
  /** Place empty cells first instead of last for this view (DBS-138 rule 4). */
  emptiesFirst?: boolean
}

export function defaultSortContext(locale = 'en'): SortContext {
  return { locale, timeZone: 'UTC' }
}

function collator(locale: string): Intl.Collator {
  // Base-letter comparison, because this sorts a list a person reads: a case, accent, Arabic
  // diacritic or alef form must not split one name into two runs, and "أحمد" and "احمد" belong
  // together. A pair that differs only below the base letter therefore ties and falls to row
  // position and then id, which keeps the order total. Exact matching, where an accent has to
  // count, is a different job and does not sort through here. Numeric collation still puts
  // "item 2" before "item 10" (DBS-131 rule 1, #3783). The cards collator is base for the same
  // reason (packages/core/src/cards/collation.ts).
  return new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })
}

function instant(value: CellValue): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const stamp = Date.parse((value as DateValue).start)
    return Number.isFinite(stamp) ? stamp : null
  }
  return null
}

function optionIndex(property: DatabaseProperty, id: string): number {
  const index = property.config.options?.findIndex((o) => o.id === id) ?? -1
  // A deleted option sorts after every defined option and before empty (DBS-134 rule 3).
  return index === -1 ? (property.config.options?.length ?? 0) + 0.5 : index
}

/** The key a select or multi-select cell sorts by: its first option in property order. */
function selectKey(property: DatabaseProperty, value: CellValue): number | null {
  if (typeof value === 'string') return optionIndex(property, value)
  if (Array.isArray(value) && value.length) {
    const ids = [...value].sort((a, b) => optionIndex(property, a) - optionIndex(property, b))
    return optionIndex(property, ids[0]!)
  }
  return null
}

function valueFor(row: DatabaseRow, property: DatabaseProperty, ctx: SortContext): CellValue {
  if (property.type === 'formula' || property.type === 'rollup') {
    if (ctx.computedError?.(row.id, property.id)) return null
    return ctx.computed?.(row.id, property.id) ?? null
  }
  return cellValue(row, property)
}

/** Compares two non-empty cells for one property. Returns 0 for an unordered pair. */
export function compareCells(
  property: DatabaseProperty,
  left: CellValue,
  right: CellValue,
  ctx: SortContext,
  sortLocale?: string,
): number {
  const result = ctx.resultType?.(property.id)
  const type =
    result === 'date'
      ? 'date'
      : result === 'number'
        ? 'number'
        : result === 'boolean'
          ? 'checkbox'
          : result === 'text'
            ? 'text'
            : property.type
  switch (type) {
    case 'title':
    case 'text':
    case 'url':
    case 'email':
      return collator(sortLocale ?? ctx.locale).compare(String(left ?? ''), String(right ?? ''))
    case 'number':
      return Number(left) - Number(right)
    case 'date':
    case 'created_time':
    case 'edited_time': {
      const a = instant(left),
        b = instant(right)
      if (a === null || b === null) return 0
      if (a !== b) return a - b
      // Equal starts order by end, with an open-ended range last among them (DBS-133 rule 3).
      const endOf = (v: CellValue) =>
        v && typeof v === 'object' && !Array.isArray(v) && (v as DateValue).end
          ? Date.parse((v as DateValue).end!)
          : Number.POSITIVE_INFINITY
      return endOf(left) - endOf(right)
    }
    case 'select':
      return (selectKey(property, left) ?? 0) - (selectKey(property, right) ?? 0)
    case 'multi_select':
      return (selectKey(property, left) ?? 0) - (selectKey(property, right) ?? 0)
    case 'checkbox':
      return Number(left === true) - Number(right === true)
    case 'relation': {
      const a = Array.isArray(left) ? left.length : 0,
        b = Array.isArray(right) ? right.length : 0
      if (a !== b) return a - b
      // Ties break on the first related id so the order is total and stable (DBS-135 rule 3).
      const key = (v: CellValue) => (Array.isArray(v) ? [...v].sort().join('\u0000') : '')
      return collator(ctx.locale).compare(key(left), key(right))
    }
    default:
      return compareValues(left, right, collator(sortLocale ?? ctx.locale))
  }
}

/** One sort clause applied to two rows, including the global empty placement rule. */
export function compareRows(
  a: DatabaseRow,
  b: DatabaseRow,
  sort: Sort,
  property: DatabaseProperty,
  ctx: SortContext,
): number {
  const left = valueFor(a, property, ctx),
    right = valueFor(b, property, ctx)
  const leftEmpty = emptyCell(left),
    rightEmpty = emptyCell(right)
  if (leftEmpty || rightEmpty) {
    if (leftEmpty && rightEmpty) return 0
    const emptyFirst = ctx.emptiesFirst === true
    return leftEmpty === emptyFirst ? -1 : 1
  }
  const delta = compareCells(property, left, right, ctx, sort.locale)
  return sort.direction === 'desc' ? -delta : delta
}

/** True when a sort clause names a property the view can no longer sort by (DBS-130 rule 4). */
export function missingSortProperty(state: DatabaseState, sort: Sort): boolean {
  const p = state.properties.find((p) => p.id === sort.propertyId)
  return !p || p.deletedAt !== null
}

/**
 * Applies a view's sorts to rows. The list is bounded, missing properties are skipped with their
 * clause left in place for the editor to warn about, and the final tie-break is row position then
 * id so equal keys keep a stable, reproducible order.
 */
export function sortRows(
  state: DatabaseState,
  rows: readonly DatabaseRow[],
  sorts: readonly Sort[],
  ctx: SortContext = defaultSortContext(),
): DatabaseRow[] {
  if (sorts.length > DATABASE_LIMITS.sorts)
    throw new DatabaseError('invalid_sort', 'A view holds at most 8 sorts')
  const clauses = sorts
    .map((sort) => ({ sort, property: state.properties.find((p) => p.id === sort.propertyId) }))
    .filter(
      (entry): entry is { sort: Sort; property: DatabaseProperty } =>
        !!entry.property && entry.property.deletedAt === null,
    )
    .map((entry) => ({ ...entry, property: activeProperty(state, entry.property.id) }))
  const out = [...rows]
  out.sort((a, b) => {
    for (const { sort, property } of clauses) {
      const delta = compareRows(a, b, sort, property, ctx)
      if (delta) return delta
    }
    if (a.position !== b.position) return a.position < b.position ? -1 : 1
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
  })
  return out
}
