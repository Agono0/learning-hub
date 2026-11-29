import { queryDatabase } from './query'
import { cellValue, validateCell } from './properties'
import { activeProperty, dbAssert } from './validation'
import { addCalendarDays, calendarToday, checkCalendarZone, civilStamp } from './calendar'
import type { DatabaseRow, DatabaseState, DatabaseView, DateValue } from './types'

export const TIMELINE_LIMITS = {
  sourceRows: 50000,
  events: 1000,
  undated: 100,
  days: 1096,
} as const
export type TimelineZoom = 'day' | 'week' | 'month' | 'quarter'
export interface TimelineWindow {
  from: string
  until: string
  timeZone: string
  locale?: string
  search?: string
}
export interface TimelineEvent {
  row: DatabaseRow
  value: DateValue
  startDay: string
  endDay: string
  milestone: boolean
  clippedStart: boolean
  clippedEnd: boolean
}
export interface TimelineResult {
  events: TimelineEvent[]
  total: number
  truncated: boolean
  undated: DatabaseRow[]
  undatedTotal: number
  groups: { key: string | null; label: string; rowIds: string[] }[]
  from: string
  until: string
}
export function timelineShift(from: string, zoom: TimelineZoom, direction: -1 | 1): string {
  civilStamp(from)
  dbAssert(
    ['day', 'week', 'month', 'quarter'].includes(zoom),
    'timeline_zoom',
    'Choose a supported timeline scale',
  )
  if (zoom === 'day') return addCalendarDays(from, direction * 14)
  if (zoom === 'week') return addCalendarDays(from, direction * 56)
  const date = new Date(civilStamp(from)),
    targetMonth = date.getUTCMonth() + direction * (zoom === 'month' ? 6 : 24)
  const last = new Date(Date.UTC(date.getUTCFullYear(), targetMonth + 1, 0)).getUTCDate()
  const shifted = new Date(
    Date.UTC(date.getUTCFullYear(), targetMonth, Math.min(date.getUTCDate(), last)),
  )
    .toISOString()
    .slice(0, 10)
  civilStamp(shifted)
  return shifted
}
export function timelineUntil(from: string, zoom: TimelineZoom): string {
  return timelineShift(from, zoom, 1)
}
/** Axis buckets follow civil months/quarters, never a guessed 30/90-day month. */
export function timelineTicks(from: string, until: string, zoom: TimelineZoom): string[] {
  const days = (civilStamp(until) - civilStamp(from)) / 86400000
  dbAssert(
    days > 0 && days <= TIMELINE_LIMITS.days,
    'timeline_window',
    'Timeline windows must contain 1 to 1096 days',
  )
  dbAssert(
    ['day', 'week', 'month', 'quarter'].includes(zoom),
    'timeline_zoom',
    'Choose a supported timeline scale',
  )
  if (zoom === 'day' || zoom === 'week')
    return Array.from({ length: Math.ceil(days / (zoom === 'day' ? 1 : 7)) }, (_, index) =>
      addCalendarDays(from, index * (zoom === 'day' ? 1 : 7)),
    )
  const result = [from],
    step = zoom === 'month' ? 1 : 3
  const date = new Date(civilStamp(from))
  date.setUTCDate(1)
  if (zoom === 'quarter') date.setUTCMonth(Math.floor(date.getUTCMonth() / 3) * 3)
  date.setUTCMonth(date.getUTCMonth() + step)
  while (date.toISOString().slice(0, 10) < until) {
    result.push(date.toISOString().slice(0, 10))
    date.setUTCMonth(date.getUTCMonth() + step)
  }
  return result
}
export function timelinePosition(
  event: Pick<TimelineEvent, 'startDay' | 'endDay'>,
  window: Pick<TimelineWindow, 'from' | 'until'>,
) {
  const from = civilStamp(window.from),
    until = civilStamp(window.until),
    start = civilStamp(event.startDay),
    end = civilStamp(addCalendarDays(event.endDay, 1))
  dbAssert(until > from, 'timeline_window', 'Timeline window must be positive')
  return {
    start: Math.max(0, (start - from) / (until - from)),
    width: Math.max(0, (Math.min(end, until) - Math.max(start, from)) / (until - from)),
  }
}
export function queryTimeline(
  state: DatabaseState,
  view: DatabaseView,
  window: TimelineWindow,
): TimelineResult {
  checkCalendarZone(window.timeZone)
  const days = (civilStamp(window.until) - civilStamp(window.from)) / 86400000
  dbAssert(
    days > 0 && days <= TIMELINE_LIMITS.days,
    'timeline_window',
    'Timeline windows must contain 1 to 1096 days',
  )
  dbAssert(
    state.rows.length <= TIMELINE_LIMITS.sourceRows,
    'timeline_limit',
    'Foreground timeline is limited to 50000 source rows',
  )
  const propertyId = view.config.timeline?.datePropertyId
  dbAssert(propertyId, 'timeline_setup', 'Choose a date property for this timeline')
  const property = activeProperty(state, propertyId)
  dbAssert(property.type === 'date', 'timeline_setup', 'Timeline requires a date property')
  const all: TimelineEvent[] = [],
    undated: DatabaseRow[] = [],
    groups = new Map<string | null, { key: string | null; label: string; rowIds: string[] }>()
  let undatedTotal = 0
  for (let offset = 0; ; offset += 1000) {
    const batch = queryDatabase(state, view, {
      offset,
      limit: 1000,
      locale: window.locale ?? 'en',
      search: window.search,
    })
    for (const group of batch.groups) {
      const existing = groups.get(group.key)
      if (existing) existing.rowIds.push(...group.rowIds)
      else groups.set(group.key, { ...group, rowIds: [...group.rowIds] })
    }
    for (const row of batch.rows) {
      const raw = cellValue(row, property)
      if (raw === null) {
        undatedTotal++
        if (undated.length < TIMELINE_LIMITS.undated) undated.push(row)
        continue
      }
      validateCell(property, raw)
      const value = raw as DateValue
      const startDay = value.hasTime
        ? calendarToday(window.timeZone, Date.parse(value.start))
        : value.start
      const endDay = value.end
        ? value.hasTime
          ? calendarToday(window.timeZone, Date.parse(value.end))
          : value.end
        : startDay
      if (startDay >= window.until || endDay < window.from) continue
      all.push({
        row,
        value,
        startDay,
        endDay,
        milestone: value.end === undefined,
        clippedStart: startDay < window.from,
        clippedEnd: endDay >= window.until,
      })
    }
    if (batch.nextOffset === null) break
  }
  const collator = new Intl.Collator(window.locale ?? 'en', { numeric: true, sensitivity: 'base' })
  all.sort(
    (a, b) =>
      a.startDay.localeCompare(b.startDay) ||
      collator.compare(a.row.title, b.row.title) ||
      a.row.id.localeCompare(b.row.id),
  )
  const events = all.slice(0, TIMELINE_LIMITS.events),
    ids = new Set(events.map((event) => event.row.id))
  // Reuse the query's group assignment, including multi-select membership and no-value lane.
  const lanes = [...groups.values()]
    .map((g) => ({ ...g, rowIds: g.rowIds.filter((id) => ids.has(id)) }))
    .filter((g) => g.rowIds.length)
  const groupProperty = view.config.groupBy ? activeProperty(state, view.config.groupBy) : null
  lanes.sort((a, b) => {
    if (a.key === null) return b.key === null ? 0 : 1
    if (b.key === null) return -1
    if (groupProperty && ['select', 'multi_select'].includes(groupProperty.type))
      return (
        (groupProperty.config.options?.findIndex((o) => o.id === a.key) ?? -1) -
        (groupProperty.config.options?.findIndex((o) => o.id === b.key) ?? -1)
      )
    return collator.compare(a.label, b.label)
  })
  return {
    events,
    total: all.length,
    truncated: all.length > events.length,
    undated,
    undatedTotal,
    groups: lanes,
    from: window.from,
    until: window.until,
  }
}
