import { queryDatabase } from './query'
import { validateView } from './views'
import { cellText, cellValue } from './properties'
import { emptyCell } from './filters'
import { activeProperty, dbAssert } from './validation'
import { addCalendarDays, calendarToday, checkCalendarZone, civilStamp } from './calendar'
import type { DatabaseRow, DatabaseState, DatabaseView, DateValue } from './types'

export type ChartType = 'bar' | 'line' | 'donut' | 'number'
export type ChartAggregation = 'count' | 'sum' | 'average' | 'min' | 'max'
export interface ChartSettings {
  chartType: ChartType
  groupPropertyId: string | null
  metricPropertyId: string | null
  aggregation: ChartAggregation
  dateGranularity: 'day' | 'week' | 'month' | 'year'
}
export interface ChartWindow {
  timeZone: string
  locale?: string
  search?: string
}
export interface ChartGroup {
  key: string
  label: string
  value: number | null
  rowCount: number
  numericCount: number
  colorIndex: number
  members?: string[]
}
export interface ChartResult {
  groups: ChartGroup[]
  table: ChartGroup[]
  total: number | null
  rowCount: number
  numericCount: number
  multiMembership: boolean
  allEmpty: boolean
  donutAllowed: boolean
  ordered: boolean
}
export const CHART_LIMITS = { sourceRows: 50000, groups: 1000, visibleGroups: 12 } as const
export function chartColorIndex(key: string): number {
  let hash = 2166136261
  for (const character of key) {
    hash ^= character.codePointAt(0)!
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0) % 8
}
export function chartDateBucket(
  value: DateValue,
  granularity: ChartSettings['dateGranularity'],
  zone: string,
): string {
  const day = value.hasTime ? calendarToday(zone, Date.parse(value.start)) : value.start
  civilStamp(day)
  if (granularity === 'year') return day.slice(0, 4)
  if (granularity === 'month') return day.slice(0, 7)
  if (granularity === 'week')
    return addCalendarDays(day, -((new Date(civilStamp(day)).getUTCDay() + 6) % 7))
  return day
}
/** Numeric emptiness stays distinct from zero; overflow is an explicit refusal. */
export function chartAggregate(
  values: readonly (number | null)[],
  aggregation: ChartAggregation,
): { value: number | null; numericCount: number } {
  const numbers = values.filter((value): value is number => value !== null)
  dbAssert(
    numbers.every((value) => Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER),
    'chart_overflow',
    'Chart value exceeds the safe numeric range',
  )
  if (aggregation === 'count') return { value: values.length, numericCount: numbers.length }
  if (!numbers.length) return { value: null, numericCount: 0 }
  let value: number
  if (aggregation === 'min') value = numbers.reduce((a, b) => Math.min(a, b))
  else if (aggregation === 'max') value = numbers.reduce((a, b) => Math.max(a, b))
  else {
    let sum = 0,
      correction = 0
    for (const number of numbers) {
      const adjusted = number - correction,
        next = sum + adjusted
      correction = next - sum - adjusted
      sum = next
      dbAssert(
        Number.isFinite(sum) && Math.abs(sum) <= Number.MAX_SAFE_INTEGER,
        'chart_overflow',
        'Chart aggregate exceeds the safe numeric range',
      )
    }
    value = aggregation === 'average' ? sum / numbers.length : sum
  }
  return { value, numericCount: numbers.length }
}
export function queryChart(
  state: DatabaseState,
  view: DatabaseView,
  window: ChartWindow,
): ChartResult {
  validateView(state, view)
  checkCalendarZone(window.timeZone)
  dbAssert(
    state.rows.length <= CHART_LIMITS.sourceRows,
    'chart_limit',
    'Foreground charts are limited to 50000 source rows',
  )
  const settings = view.config.chart
  dbAssert(settings, 'chart_setup', 'Choose chart settings')
  const group = settings.groupPropertyId ? activeProperty(state, settings.groupPropertyId) : null
  dbAssert(settings.chartType === 'number' || group, 'chart_setup', 'Choose a grouping property')
  const metric = settings.metricPropertyId ? activeProperty(state, settings.metricPropertyId) : null
  dbAssert(
    settings.aggregation === 'count' || metric?.type === 'number',
    'chart_setup',
    'Choose a number property for this aggregate',
  )
  const ordered = !!group && ['date', 'number', 'select'].includes(group.type)
  dbAssert(
    settings.chartType !== 'line' || ordered,
    'chart_order',
    'Line charts need a date, number or ordered select group. Use a bar chart instead.',
  )
  const rows: DatabaseRow[] = [],
    buckets = new Map<string, { label: string; rows: DatabaseRow[] }>()
  for (let offset = 0; ; offset += 1000) {
    const batch = queryDatabase(state, view, {
      offset,
      limit: 1000,
      locale: window.locale ?? 'en',
      search: window.search,
    })
    rows.push(...batch.rows)
    if (batch.nextOffset === null) break
  }
  const values = (items: DatabaseRow[]) =>
    items.map((row) => {
      const value = metric ? cellValue(row, metric) : null
      return typeof value === 'number' ? value : null
    })
  let multiMembership = false
  for (const row of rows) {
    const raw = group ? cellValue(row, group) : null
    let keys: { key: string; label: string }[]
    if (!group) keys = [{ key: 'all', label: 'All rows' }]
    else if (emptyCell(raw)) keys = [{ key: 'empty:', label: 'No value' }]
    else if (group.type === 'multi_select') {
      keys = (raw as string[]).map((id) => ({
        key: 'option:' + id,
        label: group.config.options?.find((option) => option.id === id)?.label ?? id,
      }))
      if (keys.length > 1) multiMembership = true
    } else if (group.type === 'select')
      keys = [{ key: 'option:' + String(raw), label: cellText(row, group, window.locale ?? 'en') }]
    else if (group.type === 'date') {
      const key = chartDateBucket(raw as DateValue, settings.dateGranularity, window.timeZone)
      keys = [{ key: 'date:' + key, label: key }]
    } else
      keys = [
        { key: group.type + ':' + String(raw), label: cellText(row, group, window.locale ?? 'en') },
      ]
    for (const { key, label } of keys) {
      let bucket = buckets.get(key)
      if (!bucket) {
        dbAssert(
          buckets.size < CHART_LIMITS.groups,
          'chart_limit',
          'Chart grouping exceeds 1000 groups. Narrow the filters.',
        )
        bucket = { label, rows: [] }
        buckets.set(key, bucket)
      }
      bucket.rows.push(row)
    }
  }
  const table: ChartGroup[] = [...buckets].map(([key, bucket]) => ({
    ...chartAggregate(values(bucket.rows), settings.aggregation),
    key,
    label: bucket.label,
    rowCount: bucket.rows.length,
    colorIndex: chartColorIndex(key),
  }))
  const collator = new Intl.Collator(window.locale ?? 'en', { numeric: true, sensitivity: 'base' })
  const byNatural = (a: ChartGroup, b: ChartGroup) => {
    if (a.key === 'empty:') return b.key === 'empty:' ? 0 : 1
    if (b.key === 'empty:') return -1
    if (group?.type === 'number') return Number(a.key.slice(7)) - Number(b.key.slice(7))
    if (group?.type === 'select')
      return (
        (group.config.options?.findIndex((option) => 'option:' + option.id === a.key) ?? -1) -
        (group.config.options?.findIndex((option) => 'option:' + option.id === b.key) ?? -1)
      )
    return collator.compare(a.label, b.label)
  }
  table.sort(byNatural)
  const ranked = [...table].sort(
      (a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity) || byNatural(a, b),
    ),
    selected = ranked.slice(0, CHART_LIMITS.visibleGroups),
    rest = ranked.slice(CHART_LIMITS.visibleGroups)
  const groups = selected.sort(
    ordered
      ? byNatural
      : (a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity) || byNatural(a, b),
  )
  if (rest.length) {
    const keys = new Set(rest.map((item) => item.key)),
      underlying = new Map<string, DatabaseRow>()
    for (const [key, bucket] of buckets)
      if (keys.has(key)) for (const row of bucket.rows) underlying.set(row.id, row)
    const items = [...underlying.values()]
    groups.push({
      ...chartAggregate(values(items), settings.aggregation),
      key: 'other:',
      label: 'Other',
      rowCount: items.length,
      colorIndex: 8,
      members: rest.map((item) => item.key),
    })
  }
  const total = chartAggregate(values(rows), settings.aggregation)
  return {
    groups,
    table,
    total: total.value,
    rowCount: rows.length,
    numericCount: total.numericCount,
    multiMembership,
    allEmpty: settings.aggregation !== 'count' && total.numericCount === 0,
    donutAllowed: table.every((item) => item.value === null || item.value >= 0),
    ordered,
  }
}
