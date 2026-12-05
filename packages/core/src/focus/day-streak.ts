/**
 * The record-based streak and weekly goal behind GET /api/metrics/streak, restored from the
 * version before #951. It is kept beside focus/streak.ts, not inside it, because that module's
 * `computeStreak` now takes dated rest days and returns a different shape. This one takes
 * ISO weekday rest days, reports `countsToday`, and the weekly goal follows the user's first
 * day of the week; the new API cannot express those, and the metrics card reads them.
 *
 * Study streak and weekly goal (AMB-903), computed from session records so
 * a correction updates the streak automatically (rule 4).
 *
 * Day boundaries come from each record's stored localDate, so a time zone
 * change never rewrites history (rule 5, AMB-907 rule 1).
 */

import {
  addDaysToKey,
  daysBetweenKeys,
  isoWeekday,
  sessionDayKey,
  weekStartFor,
  type DateKey,
} from './stats-rules'

export interface DayStreakInput {
  /** Minimum focused minutes for a day to count (default 10, adjustable 5..60 - rule 1). */
  minimumMinutes?: number
  /**
   * Weekdays the user schedules as rest, ISO 1 = Monday .. 7 = Sunday.
   * A scheduled rest day never breaks the streak and is not a miss (rule 2).
   */
  restDays?: readonly number[]
  /** Today as the viewer's local date key. */
  todayKey: DateKey
}

export interface DayStreakResult {
  /** Current consecutive counted days ending today or yesterday. */
  current: number
  /** Longest run ever, with its date range (rule 6). */
  longest: number
  longestFrom: DateKey | null
  longestTo: DateKey | null
  /** True when today itself already counts. */
  countsToday: boolean
}

export const STREAK_MINIMUM_MINUTES_DEFAULT = 10
export const STREAK_MINIMUM_MINUTES_RANGE = { min: 5, max: 60 } as const
export const WEEKLY_GOAL_MINUTES_RANGE = { min: 60, max: 2000 } as const

/** Focused seconds per local day. */
export function focusedSecondsByDay(
  records: readonly { localDate: string; focusedSeconds: number }[],
): Map<DateKey, number> {
  const byDay = new Map<DateKey, number>()
  for (const r of records) {
    const key = sessionDayKey(r)
    byDay.set(key, (byDay.get(key) ?? 0) + r.focusedSeconds)
  }
  return byDay
}

/**
 * Computes current and longest streaks (rules 1, 2, 6, 7): a day counts
 * when its focused minutes reach the minimum; a scheduled rest day keeps
 * the run alive without counting toward it; any other gap ends the run.
 */
export function computeDayStreak(
  records: readonly { localDate: string; focusedSeconds: number }[],
  input: DayStreakInput,
): DayStreakResult {
  const minimumSeconds = (input.minimumMinutes ?? STREAK_MINIMUM_MINUTES_DEFAULT) * 60
  const restDays = new Set(input.restDays ?? [])
  const byDay = focusedSecondsByDay(records)

  const dayCounts = (key: DateKey): boolean => (byDay.get(key) ?? 0) >= minimumSeconds
  const isRest = (key: DateKey): boolean => restDays.has(isoWeekday(key))

  // Walk every day from the first record to today, tracking runs. Rest days
  // keep a run alive but add nothing to its length.
  const firstKey = records.map((r) => r.localDate).sort()[0] ?? input.todayKey
  let current = 0
  let longest = 0
  let longestFrom: DateKey | null = null
  let longestTo: DateKey | null = null
  let runFrom: DateKey | null = null
  let runCounted = 0

  const days = daysBetweenKeys(firstKey, input.todayKey)
  for (let i = 0; i <= days; i++) {
    const key = addDaysToKey(firstKey, i)
    if (dayCounts(key)) {
      if (runFrom === null) runFrom = key
      runCounted += 1
      if (runCounted > longest) {
        longest = runCounted
        longestFrom = runFrom
        longestTo = key
      }
    } else if (isRest(key)) {
      // Planned rest: the run survives, unchanged (rule 2).
      continue
    } else {
      // Gap: any run ends (rule 7), unless the gap is today itself (today
      // may still be in progress; yesterday's run is still "current").
      if (key === input.todayKey) continue
      runFrom = null
      runCounted = 0
    }
  }
  // Current run = the run still open at the end of the walk.
  current = runCounted
  return {
    current,
    longest,
    longestFrom,
    longestTo,
    countsToday: dayCounts(input.todayKey),
  }
}

/** Weekly goal progress (rule 3): focused minutes against the target for the current week. */
export function weeklyGoalProgress(
  records: readonly { localDate: string; focusedSeconds: number }[],
  input: { todayKey: DateKey; firstDayOfWeek: number; goalMinutes: number },
): { minutes: number; goalMinutes: number; complete: boolean } {
  const weekStart = weekStartFor(input.todayKey, input.firstDayOfWeek)
  const seconds = records
    .filter((r) => weekStartFor(r.localDate, input.firstDayOfWeek) === weekStart)
    .reduce((sum, r) => sum + r.focusedSeconds, 0)
  const minutes = Math.round(seconds / 60)
  return { minutes, goalMinutes: input.goalMinutes, complete: minutes >= input.goalMinutes }
}
