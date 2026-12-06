/**
 * Date buckets for a grouped view (DBS-142).
 *
 * A date group is a calendar bucket, not a raw cell value: the same rows grouped by month must
 * land in `2026-11`, not in thirty day buckets. Keys are chosen so that string order is
 * chronological order within a mode (`2026-11-05`, `2026-11`, `2026-Q4`, `2026`), because the
 * group order in the query engine is otherwise a collation decision.
 *
 * A value with a time resolves its bucket in the view's time zone (CAL-004), so changing the zone
 * can move a row between day buckets; a bare calendar date is already a day and does not shift.
 * The clock is injected, so "today" and the relative buckets are testable and re-evaluate when the
 * caller refreshes.
 */
import type { DateGroupMode, DateValue } from './types'

export interface DateGroupContext {
  /** IANA zone the bucket is resolved in. */
  timeZone: string
  /** First day of the week, from the calendar preferences (CAL-003). */
  weekStart: 'monday' | 'sunday' | 'saturday'
  /** Milliseconds since the epoch; injected so relative buckets are reproducible. */
  now: number
}

/** Relative buckets in display order (DBS-142 rule 2). "No date" is the empty group, not a bucket. */
export const RELATIVE_DATE_GROUPS = ['overdue', 'today', 'tomorrow', 'this-week', 'later'] as const

const WEEK_START_INDEX: Record<DateGroupContext['weekStart'], number> = {
  sunday: 0,
  monday: 1,
  saturday: 6,
}

const DAY_MS = 86_400_000

function zonedDay(stamp: number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(stamp))
  const read = (type: string) => parts.find((part) => part.type === type)?.value ?? '00'
  return `${read('year')}-${read('month')}-${read('day')}`
}

function dayStamp(day: string): number {
  return Date.parse(`${day}T00:00:00Z`)
}

function stampDay(stamp: number): string {
  return new Date(stamp).toISOString().slice(0, 10)
}

function addDays(day: string, days: number): string {
  return stampDay(dayStamp(day) + days * DAY_MS)
}

/** The calendar day a date value falls on, in the given zone. */
export function dateGroupDay(value: DateValue, timeZone: string): string {
  if (!value.hasTime) return value.start.slice(0, 10)
  const stamp = Date.parse(value.start)
  return Number.isFinite(stamp) ? zonedDay(stamp, timeZone) : value.start.slice(0, 10)
}

/** The first day of the week that holds `day`, honouring the week-start setting (CAL-003). */
export function weekStartDay(day: string, weekStart: DateGroupContext['weekStart']): string {
  const weekday = new Date(dayStamp(day)).getUTCDay()
  const offset = (weekday - WEEK_START_INDEX[weekStart] + 7) % 7
  return addDays(day, -offset)
}

function quarterOf(day: string): number {
  return Math.floor((Number(day.slice(5, 7)) - 1) / 3) + 1
}

function relativeBucket(day: string, ctx: DateGroupContext): string {
  const today = zonedDay(ctx.now, ctx.timeZone)
  if (day < today) return 'overdue'
  if (day === today) return 'today'
  if (day === addDays(today, 1)) return 'tomorrow'
  const weekEnd = addDays(weekStartDay(today, ctx.weekStart), 6)
  return day <= weekEnd ? 'this-week' : 'later'
}

/** The group key for one date value. Keys are stable and, within a mode, chronological. */
export function dateGroupKey(
  value: DateValue,
  mode: DateGroupMode,
  ctx: DateGroupContext,
): string {
  const day = dateGroupDay(value, ctx.timeZone)
  switch (mode) {
    case 'day':
      return day
    case 'week':
      return weekStartDay(day, ctx.weekStart)
    case 'month':
      return day.slice(0, 7)
    case 'quarter':
      return `${day.slice(0, 4)}-Q${quarterOf(day)}`
    case 'year':
      return day.slice(0, 4)
    case 'relative':
      return `relative:${relativeBucket(day, ctx)}`
  }
}

const RELATIVE_LABELS: Record<string, string> = {
  'relative:overdue': 'Overdue',
  'relative:today': 'Today',
  'relative:tomorrow': 'Tomorrow',
  'relative:this-week': 'This week',
  'relative:later': 'Later',
}

/** Display label for a group key. Absolute keys label as themselves; the UI formats them. */
export function dateGroupLabel(key: string): string {
  return RELATIVE_LABELS[key] ?? key
}

/** Position of a relative bucket; 0 for every absolute key, which sort as strings. */
export function dateGroupRank(key: string): number {
  const name = key.startsWith('relative:') ? key.slice('relative:'.length) : ''
  const index = (RELATIVE_DATE_GROUPS as readonly string[]).indexOf(name)
  return index === -1 ? 0 : index + 1
}
