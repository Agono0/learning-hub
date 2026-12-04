/**
 * PLN-154 — the month view: weekly figures rolled up without inventing new ones.
 *
 * A month is a calendar month in the learner's day keys, not four weeks. A rollup sums the days it holds and never
 * averages an average, so a short week cannot skew a month. A week that crosses a month edge is cut at the edge:
 * each day is counted in exactly one month. Done minutes are `null` (not measured) when no session was logged in the
 * span, which is different from zero. Terms (a named span the learner sets) need storage and are not part of this
 * module; the month stands on its own.
 */
import { planDayAdd, planDayRange, planWeekStart } from './plan-days'

export interface PeriodDay {
  /** `YYYY-MM-DD`. */
  date: string
  plannedMinutes: number
  /** Minutes of tracked sessions that day; the number of sessions says whether anything was measured. */
  doneMinutes: number
  sessions: number
}

export interface PlanPeriodTotals {
  days: number
  plannedMinutes: number
  /** Null when no session was logged in the span: not measured, not zero. */
  doneMinutes: number | null
  sessions: number
}

export interface MonthWeek extends PlanPeriodTotals {
  /** First in-month day of this slice of a week. */
  from: string
  /** Last in-month day of this slice. */
  to: string
  /** True when the week continues into the previous or next month. */
  partial: boolean
}

export interface MonthRollup extends PlanPeriodTotals {
  month: string
  from: string
  to: string
  weeks: MonthWeek[]
}

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/

export function isMonthKey(v: string): boolean {
  return MONTH.test(v)
}

/** First and last day key of a calendar month. */
export function monthBounds(month: string): { from: string; to: string } {
  const m = MONTH.exec(month)
  if (!m) throw new RangeError('month must be YYYY-MM')
  const y = Number(m[1])
  const mo = Number(m[2])
  const last = new Date(Date.UTC(y, mo, 0)).getUTCDate()
  return { from: `${m[1]}-${m[2]}-01`, to: `${m[1]}-${m[2]}-${String(last).padStart(2, '0')}` }
}

/** The month key a day belongs to. */
export function monthOfDay(day: string): string {
  return day.slice(0, 7)
}

function sum(days: readonly PeriodDay[]): PlanPeriodTotals {
  const sessions = days.reduce((n, d) => n + Math.max(0, Math.round(d.sessions)), 0)
  const done = days.reduce((n, d) => n + Math.max(0, Math.round(d.doneMinutes)), 0)
  return {
    days: days.length,
    plannedMinutes: days.reduce((n, d) => n + Math.max(0, Math.round(d.plannedMinutes)), 0),
    doneMinutes: sessions > 0 ? done : null,
    sessions,
  }
}

/**
 * Roll up one month. `days` may hold more than the month (a caller can fetch a wider range); only the month's own
 * days count, and a day missing from the input counts as a day with nothing planned and nothing logged.
 */
export function rollupMonth(
  month: string,
  weekStart: number,
  days: readonly PeriodDay[],
): MonthRollup {
  const { from, to } = monthBounds(month)
  const byDate = new Map(days.map((d) => [d.date, d]))
  const own: PeriodDay[] = planDayRange(from, to).map(
    (date) => byDate.get(date) ?? { date, plannedMinutes: 0, doneMinutes: 0, sessions: 0 },
  )
  const weeks: MonthWeek[] = []
  let cursor = from
  while (cursor <= to) {
    const start = planWeekStart(cursor, weekStart)
    const end = planDayAdd(start, 6)
    const sliceTo = end < to ? end : to
    const slice = own.filter((d) => d.date >= cursor && d.date <= sliceTo)
    weeks.push({
      from: cursor,
      to: sliceTo,
      partial: start < from || end > to,
      ...sum(slice),
    })
    cursor = planDayAdd(sliceTo, 1)
  }
  return { month, from, to, weeks, ...sum(own) }
}
