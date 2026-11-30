import { cellText, cellValue } from './properties'
import { compareValues, dateGroup, emptyCell, matchesFilter } from './filters'
import { activeProperty, dbAssert } from './validation'
import { validateView } from './views'
import {
  DATABASE_LIMITS,
  type DatabaseRow,
  type DatabaseState,
  type DatabaseView,
  type DateValue,
  type QueryResult,
} from './types'

/** Deterministic in-memory baseline. Offset windows do not claim SQL pushdown or incremental work. */
export function queryDatabase(
  state: DatabaseState,
  view: DatabaseView,
  options: { locale?: string; offset?: number; limit?: number; search?: string } = {},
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
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'variant' })
  const search = options.search?.normalize('NFC').toLocaleLowerCase(locale)
  const props = state.properties.filter((p) => p.deletedAt === null)
  const rows = state.rows.filter(
    (r) =>
      r.deletedAt === null &&
      matchesFilter(state, r, view.config.filter, locale) &&
      (!search ||
        props.some((p) =>
          cellText(r, p, locale).normalize('NFC').toLocaleLowerCase(locale).includes(search),
        )),
  )
  rows.sort((a, b) => {
    for (const s of view.config.sorts) {
      const p = activeProperty(state, s.propertyId),
        left = cellValue(a, p),
        right = cellValue(b, p)
      // Empty stays last for ascending and descending sorts.
      const d =
        emptyCell(left) || emptyCell(right)
          ? Number(emptyCell(left)) - Number(emptyCell(right))
          : compareValues(left, right, collator) * (s.direction === 'desc' ? -1 : 1)
      if (d) return d
    }
    return a.position < b.position
      ? -1
      : a.position > b.position
        ? 1
        : a.id < b.id
          ? -1
          : a.id > b.id
            ? 1
            : 0
  })
  const window = rows.slice(offset, offset + limit),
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
      return collator.compare(a, b)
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
