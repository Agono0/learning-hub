/**
 * Habit streak, skip and repair rules (spec 08 file 04, AMB-301, 304).
 *
 * Day-based schedules count consecutive scheduled days; unscheduled and
 * paused days neither add nor break (rule 2). `timesPerWeek` counts
 * consecutive weeks that met their quota. A skip keeps the streak but
 * adds nothing; a repair counts like a completed day for the streak and
 * is always shown as repaired, never as done. A streak is capped at the
 * number of scheduled days (or weeks) since the habit was created, so
 * repairs can never inflate it (rule 6).
 */
import {
  shiftHabitDate,
  dateRange,
  habitWeekStart,
  isPaused,
  isScheduledOn,
  type HabitSchedule,
  type PauseRange,
  type WeekStart,
} from './schedule'

export type HabitEntryState = 'done' | 'repaired' | 'skipped'

export interface HabitEntry {
  /** Local date string stored with the entry, never a UTC instant (rule 7). */
  localDate: string
  state: HabitEntryState
  value?: number
}

export interface HabitContext {
  schedule: HabitSchedule
  /** Local date the habit was created. */
  createdOn: string
  pause?: PauseRange | null
  weekStart?: WeekStart
}

export interface HabitStreak {
  current: number
  longest: number
  /** Scheduled days (or weeks) since creation that could have counted. */
  cap: number
}

export const REPAIR_WINDOW_DAYS = 30
export const REPAIR_MAX_DAYS = 2
export const SKIP_MAX_PER_WINDOW = 2
export const SKIP_WINDOW_DAYS = 30
export const LOCK_HOURS = 24

function byDate(entries: HabitEntry[]): Map<string, HabitEntry> {
  return new Map(entries.map((e) => [e.localDate, e]))
}

/** Outcome of one scheduled day for the streak walk. */
type DayOutcome = 'count' | 'neutral' | 'miss'

function dayOutcome(
  ctx: HabitContext,
  map: Map<string, HabitEntry>,
  date: string,
  today: string,
): DayOutcome {
  if (isPaused(ctx.pause, date)) return 'neutral'
  const e = map.get(date)
  if (e?.state === 'done' || e?.state === 'repaired') return 'count'
  if (e?.state === 'skipped') return 'neutral'
  // Today is not over yet: pending, never a miss.
  return date >= today ? 'neutral' : 'miss'
}

/** Streak for any schedule type, from stored entries only (AMB-305 rule 4). */
export function computeHabitStreak(
  ctx: HabitContext,
  entries: HabitEntry[],
  today: string,
): HabitStreak {
  const map = byDate(entries)
  let current = 0
  let longest = 0
  let cap = 0

  if (ctx.schedule.type === 'timesPerWeek') {
    const ws = ctx.weekStart ?? 1
    const quota = ctx.schedule.times
    let week = habitWeekStart(ctx.createdOn, ws)
    const thisWeek = habitWeekStart(today, ws)
    while (week <= thisWeek) {
      const days = dateRange(week, shiftHabitDate(week, 6))
      const live = days.filter((d) => !isPaused(ctx.pause, d))
      const done = days.filter((d) => {
        const s = map.get(d)?.state
        return s === 'done' || s === 'repaired'
      }).length
      const over = week < thisWeek
      if (live.length === 0) {
        // A fully paused week is neutral.
      } else if (done >= quota) {
        current += 1
        cap += 1
      } else if (over) {
        current = 0
        cap += 1
      } else {
        // Current week still open and not met: pending, no change.
      }
      longest = Math.max(longest, current)
      week = shiftHabitDate(week, 7)
    }
    return { current, longest, cap: Math.max(cap, 0) }
  }

  for (const date of dateRange(ctx.createdOn, today)) {
    if (!isScheduledOn(ctx.schedule, date)) continue
    const out = dayOutcome(ctx, map, date, today)
    if (out === 'count') {
      current += 1
      cap += 1
    } else if (out === 'miss') {
      current = 0
      cap += 1
    }
    longest = Math.max(longest, current)
  }
  // Rule 6: never above the scheduled days since creation.
  return { current: Math.min(current, cap), longest: Math.min(longest, cap), cap }
}

/** Scheduled days (day-based types) with no entry, not paused, already over. */
export function missedDates(ctx: HabitContext, entries: HabitEntry[], today: string): string[] {
  if (ctx.schedule.type === 'timesPerWeek') return []
  const map = byDate(entries)
  return dateRange(ctx.createdOn, shiftHabitDate(today, -1)).filter(
    (d) => isScheduledOn(ctx.schedule, d) && dayOutcome(ctx, map, d, today) === 'miss',
  )
}

export interface RepairPlan {
  available: boolean
  /** The missed scheduled days a repair would cover (at most 2), oldest first. */
  days: string[]
  reason?: 'week-habit' | 'recent-repair' | 'nothing-missed' | 'too-many-missed'
}

/**
 * Repair (AMB-301 rule 4): once per 30 days per habit, covers the
 * trailing run of missed scheduled days only when that run is 1 or 2
 * days long, and marks them repaired.
 */
export function planRepair(ctx: HabitContext, entries: HabitEntry[], today: string): RepairPlan {
  if (ctx.schedule.type === 'timesPerWeek') {
    return { available: false, days: [], reason: 'week-habit' }
  }
  const lastRepair = entries
    .filter((e) => e.state === 'repaired')
    .map((e) => e.localDate)
    .sort()
    .pop()
  if (lastRepair && lastRepair > shiftHabitDate(today, -REPAIR_WINDOW_DAYS)) {
    return { available: false, days: [], reason: 'recent-repair' }
  }
  const map = byDate(entries)
  // Walk back from yesterday over scheduled days: the trailing misses.
  const trailing: string[] = []
  for (let d = shiftHabitDate(today, -1); d >= ctx.createdOn; d = shiftHabitDate(d, -1)) {
    if (!isScheduledOn(ctx.schedule, d) || isPaused(ctx.pause, d)) continue
    const o = dayOutcome(ctx, map, d, today)
    if (o === 'miss') trailing.push(d)
    else break
  }
  if (trailing.length === 0) return { available: false, days: [], reason: 'nothing-missed' }
  if (trailing.length > REPAIR_MAX_DAYS) {
    return { available: false, days: [], reason: 'too-many-missed' }
  }
  return { available: true, days: trailing.reverse() }
}

/** Skips used in the 30 days up to and including `date` (AMB-304 rule 1). */
export function skipsInWindow(entries: HabitEntry[], date: string): number {
  const from = shiftHabitDate(date, -(SKIP_WINDOW_DAYS - 1))
  return entries.filter((e) => e.state === 'skipped' && e.localDate >= from && e.localDate <= date)
    .length
}

/** A skip needs a scheduled, unpaused, not-yet-recorded day and a free skip. */
export function canSkip(ctx: HabitContext, entries: HabitEntry[], date: string): boolean {
  if (ctx.schedule.type !== 'timesPerWeek' && !isScheduledOn(ctx.schedule, date)) return false
  if (isPaused(ctx.pause, date)) return false
  if (entries.some((e) => e.localDate === date)) return false
  return skipsInWindow(entries, date) < SKIP_MAX_PER_WINDOW
}

/**
 * Whether a check-in made at `createdAtMs` can still be undone: within
 * 24 hours it reverts exactly; after that the day is locked and a
 * correction is recorded as an edit (AMB-301 rule 5).
 */
export function isEntryLocked(createdAtMs: number, nowMs: number): boolean {
  return nowMs - createdAtMs > LOCK_HOURS * 3_600_000
}

/**
 * A day can still be skipped or checked after it ended only inside the
 * same 24 hour window (AMB-304 rule 5): the day that just ended is open
 * until 24 hours after its local midnight end.
 */
export function isDayOpen(date: string, nowMs: number, tzOffsetMinutes: number): boolean {
  // Local midnight at the end of `date`, as a UTC instant.
  const endUtc = Date.parse(`${shiftHabitDate(date, 1)}T00:00:00Z`) + tzOffsetMinutes * 60_000
  return nowMs <= endUtc + LOCK_HOURS * 3_600_000
}

/**
 * The local date a check-in counts for. With the late night option on,
 * a completion between midnight and 3 AM counts for the previous day,
 * and the result says so (AMB-301 rule 3).
 */
export function effectiveCheckDate(
  nowMs: number,
  tzOffsetMinutes: number,
  lateNight: boolean,
): { date: string; countedForPrevious: boolean } {
  const local = new Date(nowMs - tzOffsetMinutes * 60_000)
  const date = local.toISOString().slice(0, 10)
  if (lateNight && local.getUTCHours() < 3) {
    return { date: shiftHabitDate(date, -1), countedForPrevious: true }
  }
  return { date, countedForPrevious: false }
}
