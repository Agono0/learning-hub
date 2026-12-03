/**
 * Habit adherence statistics and export (spec 08 file 04, AMB-305, 304
 * rule 6). Everything is computed from stored entries, never from a
 * running counter, so a data fix corrects it. Skips and pauses are
 * counted on their own and never folded into misses.
 */
import { shiftHabitDate, dateRange, dayNumber, isPaused, isScheduledOn } from './schedule'
import { computeHabitStreak, type HabitContext, type HabitEntry } from './streak'

export const ADHERENCE_WINDOWS = [7, 30, 90] as const
/** A habit younger than this shows "not enough data" (AMB-305 rule 2). */
export const MIN_HABIT_AGE_DAYS = 7
/** A trend difference under this many points is called within noise (rule 3). */
export const TREND_NOISE_POINTS = 5

export interface Adherence {
  windowDays: number
  /** Scheduled days (or the weekly quota share) the window holds, paused and skipped days excluded. */
  scheduled: number
  completed: number
  repaired: number
  skipped: number
  pausedDays: number
  /** Percent 0..100, or null while the habit is too young. */
  percent: number | null
  notEnoughData: boolean
}

/** Adherence over the `windowDays` ending on `today` (window-bounded by creation). */
export function habitAdherence(
  ctx: HabitContext,
  entries: HabitEntry[],
  today: string,
  windowDays: number,
  endOverride?: string,
): Adherence {
  const end = endOverride ?? today
  const start = shiftHabitDate(end, -(windowDays - 1))
  const from = start < ctx.createdOn ? ctx.createdOn : start
  const age = dayNumber(today) - dayNumber(ctx.createdOn) + 1
  const map = new Map(entries.map((e) => [e.localDate, e]))
  let scheduled = 0
  let completed = 0
  let repaired = 0
  let skipped = 0
  let pausedDays = 0

  if (from <= end) {
    if (ctx.schedule.type === 'timesPerWeek') {
      // Weekly habits: the quota share of the window, against days done.
      const live = dateRange(from, end).filter((d) => {
        if (isPaused(ctx.pause, d)) {
          pausedDays += 1
          return false
        }
        return true
      })
      scheduled = Math.ceil((ctx.schedule.times * live.length) / 7)
      for (const d of live) {
        const s = map.get(d)?.state
        if (s === 'done') completed += 1
        else if (s === 'repaired') repaired += 1
        else if (s === 'skipped') skipped += 1
      }
      completed = Math.min(completed, scheduled)
    } else {
      for (const d of dateRange(from, end)) {
        if (!isScheduledOn(ctx.schedule, d)) continue
        if (isPaused(ctx.pause, d)) {
          pausedDays += 1
          continue
        }
        const s = map.get(d)?.state
        if (s === 'skipped') {
          skipped += 1
          continue
        }
        if (s === 'repaired') repaired += 1
        // Today is not over: count it only once it is done.
        if (d === today && s !== 'done') continue
        scheduled += 1
        if (s === 'done') completed += 1
      }
    }
  }
  const notEnoughData = age < MIN_HABIT_AGE_DAYS
  return {
    windowDays,
    scheduled,
    completed,
    repaired,
    skipped,
    pausedDays,
    percent: notEnoughData || scheduled === 0 ? null : Math.round((completed / scheduled) * 100),
    notEnoughData,
  }
}

export interface Trend {
  /** Points, current minus previous; null when either window has no percent. */
  difference: number | null
  direction: 'up' | 'down' | 'flat'
  /** True when the difference is under the noise threshold. */
  withinNoise: boolean
}

/** Current window against the previous window of the same length (AMB-305 rule 3). */
export function habitTrend(
  ctx: HabitContext,
  entries: HabitEntry[],
  today: string,
  windowDays: number,
): Trend {
  const cur = habitAdherence(ctx, entries, today, windowDays)
  const prev = habitAdherence(ctx, entries, today, windowDays, shiftHabitDate(today, -windowDays))
  if (cur.percent === null || prev.percent === null) {
    return { difference: null, direction: 'flat', withinNoise: true }
  }
  const difference = cur.percent - prev.percent
  const withinNoise = Math.abs(difference) < TREND_NOISE_POINTS
  return {
    difference,
    withinNoise,
    direction: withinNoise ? 'flat' : difference > 0 ? 'up' : 'down',
  }
}

export interface HabitStats {
  windows: Adherence[]
  trend: Trend
  currentStreak: number
  longestStreak: number
}

export function habitStats(ctx: HabitContext, entries: HabitEntry[], today: string): HabitStats {
  const streak = computeHabitStreak(ctx, entries, today)
  return {
    windows: ADHERENCE_WINDOWS.map((w) => habitAdherence(ctx, entries, today, w)),
    trend: habitTrend(ctx, entries, today, 30),
    currentStreak: streak.current,
    longestStreak: streak.longest,
  }
}

export interface ExportEntry extends HabitEntry {
  habit: string
  source: string
}

function csvCell(v: string | number): string {
  const s = String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** CSV with one row per entry: habit, local date, state, value, source (AMB-305 rule 5). */
export function habitEntriesToCsv(entries: ExportEntry[]): string {
  const lines = ['habit,local_date,state,value,source']
  for (const e of [...entries].sort((a, b) =>
    a.habit === b.habit ? (a.localDate < b.localDate ? -1 : 1) : a.habit < b.habit ? -1 : 1,
  )) {
    lines.push([e.habit, e.localDate, e.state, e.value ?? '', e.source].map(csvCell).join(','))
  }
  return lines.join('\n') + '\n'
}
