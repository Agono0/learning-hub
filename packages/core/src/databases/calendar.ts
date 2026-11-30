import { queryDatabase } from './query'
import { cellValue, validateCell } from './properties'
import { activeProperty, dbAssert } from './validation'
import type { DatabaseRow, DatabaseState, DatabaseView, DateValue } from './types'

export const CALENDAR_LIMITS = { sourceRows: 50000, events: 1000, days: 62 } as const
const DAY = 86400000
export interface CalendarWindow {
  from: string
  until: string
  timeZone: string
  locale?: string
  search?: string
}
export interface CalendarEvent {
  row: DatabaseRow
  startDay: string
  endDay: string
  allDay: boolean
  value: DateValue
}
export interface CalendarResult {
  events: CalendarEvent[]
  total: number
  truncated: boolean
  undated: DatabaseRow[]
  undatedTotal: number
  from: string
  until: string
}
export function civilStamp(day: string): number {
  const stamp = Date.parse(day + 'T00:00:00Z')
  dbAssert(
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
      Number.isFinite(stamp) &&
      new Date(stamp).toISOString().slice(0, 10) === day,
    'invalid_day',
    'Choose a valid calendar day',
  )
  return stamp
}
export function addCalendarDays(day: string, days: number): string {
  dbAssert(
    Number.isSafeInteger(days) && Math.abs(days) <= 36600,
    'invalid_day',
    'Calendar movement is limited to 100 years',
  )
  const value = new Date(civilStamp(day) + days * DAY).toISOString().slice(0, 10)
  civilStamp(value)
  return value
}
export function checkCalendarZone(timeZone: string): void {
  try {
    new Intl.DateTimeFormat('en', { timeZone }).format(0)
  } catch {
    dbAssert(false, 'invalid_timezone', 'Choose a valid IANA timezone')
  }
}
function zonedParts(stamp: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA-u-nu-latn', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(stamp)
  const part = (key: string) => parts.find((p) => p.type === key)!.value
  return {
    day: `${part('year')}-${part('month')}-${part('day')}`,
    clock: `${part('hour')}:${part('minute')}:${part('second')}`,
  }
}
export function calendarToday(timeZone: string, now: number): string {
  checkCalendarZone(timeZone)
  dbAssert(Number.isFinite(now), 'invalid_clock', 'Invalid current date')
  return zonedParts(now, timeZone).day
}
/** Solve a wall clock in an IANA zone. Refuse DST gaps and folds rather than guessing. */
function wallTime(day: string, clock: string, timeZone: string, milliseconds = 0): string {
  const target =
    civilStamp(day) +
    Number(clock.slice(0, 2)) * 3600000 +
    Number(clock.slice(3, 5)) * 60000 +
    Number(clock.slice(6, 8)) * 1000 +
    milliseconds
  const offsets = new Set<number>()
  for (let hour = -48; hour <= 48; hour += 6) {
    const stamp = target + hour * 3600000,
      parts = zonedParts(stamp, timeZone)
    offsets.add(Date.parse(`${parts.day}T${parts.clock}Z`) - (stamp - (stamp % 1000)))
  }
  const matches = [...offsets]
    .map((offset) => target - offset)
    .filter((stamp) => {
      const parts = zonedParts(stamp, timeZone)
      return parts.day === day && parts.clock === clock
    })
  dbAssert(
    matches.length === 1,
    'ambiguous_time',
    'This local time is missing or repeated at a timezone transition. Choose an explicit date value instead.',
  )
  return new Date(matches[0]).toISOString()
}
export function moveCalendarDate(
  value: DateValue,
  targetDay: string,
  viewerZone: string,
): DateValue {
  checkCalendarZone(viewerZone)
  civilStamp(targetDay)
  const property = {
    id: '',
    name: '',
    type: 'date' as const,
    config: {},
    position: '',
    deletedAt: null,
  }
  validateCell(property, value)
  const firstDay = value.hasTime ? calendarToday(viewerZone, Date.parse(value.start)) : value.start
  const delta = (civilStamp(targetDay) - civilStamp(firstDay)) / DAY
  const shift = (raw: string) => {
    if (!value.hasTime) return addCalendarDays(raw, delta)
    const stamp = Date.parse(raw),
      parts = zonedParts(stamp, viewerZone)
    return wallTime(addCalendarDays(parts.day, delta), parts.clock, viewerZone, stamp % 1000)
  }
  const result = {
    ...value,
    start: shift(value.start),
    ...(value.end ? { end: shift(value.end) } : {}),
  }
  validateCell(property, result)
  return result
}
export function resizeCalendarDate(
  value: DateValue,
  edge: 'start' | 'end',
  targetDay: string,
  viewerZone: string,
): DateValue {
  checkCalendarZone(viewerZone)
  civilStamp(targetDay)
  const original = edge === 'start' ? value.start : (value.end ?? value.start)
  const stamp = Date.parse(original),
    parts = value.hasTime ? zonedParts(stamp, viewerZone) : null
  const next = parts ? wallTime(targetDay, parts.clock, viewerZone, stamp % 1000) : targetDay
  const result = { ...value, [edge]: next }
  validateCell(
    { id: '', name: '', type: 'date', config: {}, position: '', deletedAt: null },
    result,
  )
  return result
}
export function calendarGrid(focus: string, weekStart: 0 | 1 | 6): string[] {
  civilStamp(focus)
  dbAssert([0, 1, 6].includes(weekStart), 'invalid_week_start', 'Choose Saturday, Sunday or Monday')
  const monthStart = focus.slice(0, 7) + '-01'
  const offset = (new Date(civilStamp(monthStart)).getUTCDay() - weekStart + 7) % 7
  return Array.from({ length: 42 }, (_, i) => addCalendarDays(monthStart, i - offset))
}
export function queryCalendar(
  state: DatabaseState,
  view: DatabaseView,
  window: CalendarWindow,
): CalendarResult {
  checkCalendarZone(window.timeZone)
  const days = (civilStamp(window.until) - civilStamp(window.from)) / DAY
  dbAssert(
    days > 0 && days <= CALENDAR_LIMITS.days,
    'calendar_window',
    'Calendar windows must contain 1 to 62 days',
  )
  dbAssert(
    state.rows.length <= CALENDAR_LIMITS.sourceRows,
    'calendar_limit',
    'Foreground calendar is limited to 50000 source rows',
  )
  const propertyId = view.config.calendar?.datePropertyId
  dbAssert(propertyId, 'calendar_setup', 'Choose a date property for this calendar')
  const property = activeProperty(state, propertyId)
  dbAssert(property.type === 'date', 'calendar_setup', 'Calendar requires a date property')
  const result: CalendarResult = {
    events: [],
    total: 0,
    truncated: false,
    undated: [],
    undatedTotal: 0,
    from: window.from,
    until: window.until,
  }
  const all: CalendarEvent[] = []
  for (let offset = 0; ; offset += 1000) {
    const batch = queryDatabase(state, view, {
      offset,
      limit: 1000,
      locale: window.locale ?? 'en',
      search: window.search,
    })
    for (const row of batch.rows) {
      const raw = cellValue(row, property)
      if (raw === null) {
        result.undatedTotal++
        if (result.undated.length < 100) result.undated.push(row)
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
      result.total++
      all.push({ row, startDay, endDay, allDay: !value.hasTime, value })
    }
    if (batch.nextOffset === null) break
  }
  const collator = new Intl.Collator(window.locale ?? 'en', { numeric: true, sensitivity: 'base' })
  all.sort(
    (a, b) =>
      a.startDay.localeCompare(b.startDay) ||
      Number(b.allDay) - Number(a.allDay) ||
      (a.allDay ? 0 : Date.parse(a.value.start) - Date.parse(b.value.start)) ||
      collator.compare(a.row.title, b.row.title) ||
      a.row.id.localeCompare(b.row.id),
  )
  result.events = all.slice(0, CALENDAR_LIMITS.events)
  result.truncated = result.total > result.events.length
  return result
}
