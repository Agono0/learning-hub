/**
 * Focus time statistics (AMB-902), computed from focus session records.
 * Every aggregation goes through stats-rules.ts so screens never disagree
 * (AMB-907). All math is in seconds; rounding is display-only.
 */

import {
  addDaysToKey,
  daysBetweenKeys,
  monthKeyFor,
  secondsToDisplayMinutes,
  sessionDayKey,
  weekStartFor,
  type DateKey,
} from './stats-rules'

export interface FocusStatsInput {
  /** Today as a local date key for the VIEWER. */
  todayKey: DateKey
  /** Configured first day of week, 1 = Monday .. 7 = Sunday. */
  firstDayOfWeek: number
  /** Window for best-hours analysis (AMB-902 rule 4 fixes 90 days). */
  bestHoursDays?: number
}

export interface FocusSessionLike {
  startedAt: string
  endedAt: string
  localDate: string
  focusedSeconds: number
}

export interface PeriodTotals {
  /** Focused minutes, rounded for display (never paused, never planned - rule 1). */
  todayMinutes: number
  weekMinutes: number
  monthMinutes: number
  /** The configured first day the week totals start from (rule 2 label). */
  weekStartsOn: number
}

export interface DayPoint {
  date: DateKey
  minutes: number
  /** Sessions that crossed midnight count toward their start date (rule 2). */
  crossedMidnight: boolean
}

export interface HourBand {
  /** 0..23 local start hour of the band. */
  hour: number
  minutes: number
  /** Sessions behind the band, stated next to the value (rule 4). */
  sessions: number
}

export interface PeriodComparison {
  currentMinutes: number
  previousMinutes: number
  deltaMinutes: number
  /** Percent change; null when the previous period had no focus time. */
  deltaPercent: number | null
  /** Rule 5: previous period has under 3 sessions, so the comparison is weak. */
  previousSparse: boolean
}

function sumSeconds(records: readonly FocusSessionLike[]): number {
  return records.reduce((sum, r) => sum + r.focusedSeconds, 0)
}

/** Totals for today / this week / this month (rules 1-3). */
export function periodTotals(
  records: readonly FocusSessionLike[],
  input: FocusStatsInput,
): PeriodTotals {
  const weekStart = weekStartFor(input.todayKey, input.firstDayOfWeek)
  const monthKey = monthKeyFor(input.todayKey)
  return {
    todayMinutes: secondsToDisplayMinutes(
      sumSeconds(records.filter((r) => sessionDayKey(r) === input.todayKey)),
    ),
    weekMinutes: secondsToDisplayMinutes(
      sumSeconds(
        records.filter((r) => weekStartFor(sessionDayKey(r), input.firstDayOfWeek) === weekStart),
      ),
    ),
    monthMinutes: secondsToDisplayMinutes(
      sumSeconds(records.filter((r) => monthKeyFor(sessionDayKey(r)) === monthKey)),
    ),
    weekStartsOn: input.firstDayOfWeek,
  }
}

/** Per-day series for the bar chart and its table alternative (rule 3). */
export function perDaySeries(
  records: readonly FocusSessionLike[],
  input: FocusStatsInput & { days: number },
): DayPoint[] {
  const start = addDaysToKey(input.todayKey, -(input.days - 1))
  const byDay = new Map<DateKey, { seconds: number; crossed: boolean }>()
  for (const r of records) {
    const key = sessionDayKey(r)
    if (daysBetweenKeys(start, key) < 0 || daysBetweenKeys(key, input.todayKey) < 0) continue
    const entry = byDay.get(key) ?? { seconds: 0, crossed: false }
    entry.seconds += r.focusedSeconds
    const hours = (Date.parse(r.endedAt) - Date.parse(r.startedAt)) / 3_600_000
    if (hours >= 24) entry.crossed = true
    byDay.set(key, entry)
  }
  const out: DayPoint[] = []
  for (let d = 0; d < input.days; d++) {
    const key = addDaysToKey(start, d)
    const entry = byDay.get(key)
    out.push({
      date: key,
      minutes: secondsToDisplayMinutes(entry?.seconds ?? 0),
      crossedMidnight: entry?.crossed ?? false,
    })
  }
  return out
}

/**
 * Best hours of the day from the last 90 days (rule 4): sessions are
 * attributed to the local hour they STARTED in, and every band reports the
 * number of sessions behind it.
 */
export function bestHours(
  records: readonly FocusSessionLike[],
  input: FocusStatsInput,
): HourBand[] {
  const days = input.bestHoursDays ?? 90
  const start = addDaysToKey(input.todayKey, -(days - 1))
  const bands = new Map<number, { seconds: number; sessions: number }>()
  for (const r of records) {
    const key = sessionDayKey(r)
    if (daysBetweenKeys(start, key) < 0 || daysBetweenKeys(key, input.todayKey) < 0) continue
    const hour = new Date(r.startedAt).getHours()
    const band = bands.get(hour) ?? { seconds: 0, sessions: 0 }
    band.seconds += r.focusedSeconds
    band.sessions += 1
    bands.set(hour, band)
  }
  return [...bands.entries()]
    .map(([hour, b]) => ({
      hour,
      minutes: secondsToDisplayMinutes(b.seconds),
      sessions: b.sessions,
    }))
    .sort((a, b) => b.minutes - a.minutes)
}

/**
 * Current period vs the previous one (rule 5): difference in minutes and
 * percent, flagged when the previous period has under 3 sessions.
 */
export function compareWithPrevious(
  records: readonly FocusSessionLike[],
  input: FocusStatsInput & { periodDays: number },
): PeriodComparison {
  const { periodDays, todayKey } = input
  const currentStart = addDaysToKey(todayKey, -(periodDays - 1))
  const previousStart = addDaysToKey(currentStart, -periodDays)
  const inRange = (r: FocusSessionLike, from: DateKey, to: DateKey) => {
    const key = sessionDayKey(r)
    return daysBetweenKeys(from, key) >= 0 && daysBetweenKeys(key, to) >= 0
  }
  const previousEnd = addDaysToKey(currentStart, -1)
  const current = records.filter((r) => inRange(r, currentStart, todayKey))
  const previous = records.filter((r) => inRange(r, previousStart, previousEnd))
  const currentSeconds = sumSeconds(current)
  const previousSeconds = sumSeconds(previous)
  const delta = secondsToDisplayMinutes(currentSeconds - previousSeconds)
  return {
    currentMinutes: secondsToDisplayMinutes(currentSeconds),
    previousMinutes: secondsToDisplayMinutes(previousSeconds),
    deltaMinutes: delta,
    deltaPercent:
      previousSeconds > 0
        ? Math.round(((currentSeconds - previousSeconds) / previousSeconds) * 100)
        : null,
    previousSparse: previous.length < 3,
  }
}
