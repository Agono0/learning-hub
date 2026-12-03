/**
 * Study streak and weekly goal (AMB-903).
 *
 * A day counts when focused minutes reach a minimum (10 by default, adjustable
 * from 5 to 60). A rest day the user scheduled does not break the streak and is
 * shown as a planned rest rather than a miss. A gap of more than one day resets
 * the current streak to zero and keeps the longest. Everything is computed from
 * the session records using the local date stored with each session, so a
 * correction updates the streak and a time zone change never rewrites history.
 */

export const STREAK_MINIMUM = { default: 10, min: 5, max: 60 } as const
export const WEEKLY_GOAL = { min: 60, max: 2_000 } as const

export interface SessionDay {
  /** Local date of the session, `YYYY-MM-DD`, recorded with the session itself. */
  localDate: string
  focusedMinutes: number
}

export interface StreakResult {
  current: number
  longest: number
  longestRange: { from: string; to: string } | null
  /** Scheduled rest days that fell inside the streak, shown as planned rests. */
  plannedRestDays: string[]
}

function toDayNumber(date: string): number {
  return Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000)
}

function fromDayNumber(day: number): string {
  return new Date(day * 86_400_000).toISOString().slice(0, 10)
}

/** Totals per local day, so several sessions on one day count once. */
export function minutesByDay(days: readonly SessionDay[]): Map<string, number> {
  const totals = new Map<string, number>()
  for (const day of days) {
    totals.set(day.localDate, (totals.get(day.localDate) ?? 0) + Math.max(0, day.focusedMinutes))
  }
  return totals
}

/** The streak over the recorded days, with the longest run and its range. */
export function computeStreak(opts: {
  days: readonly SessionDay[]
  minimumMinutes?: number
  restDays?: readonly string[]
  /** The local date the streak is being read on, used for the current run only. */
  today?: string
}): StreakResult {
  const minimum = Math.min(
    STREAK_MINIMUM.max,
    Math.max(STREAK_MINIMUM.min, opts.minimumMinutes ?? STREAK_MINIMUM.default),
  )
  const totals = minutesByDay(opts.days)
  const rest = new Set(opts.restDays ?? [])
  const counted = [...totals.entries()]
    .filter(([date, minutes]) => minutes >= minimum && !rest.has(date))
    .map(([date]) => date)
    .sort()
  const plannedRestDays = [...rest].filter((date) => totals.has(date)).sort()

  if (counted.length === 0) {
    return { current: 0, longest: 0, longestRange: null, plannedRestDays }
  }

  let longest = 1
  let longestStart = counted[0]
  let longestEnd = counted[0]
  let runStart = counted[0]
  let previous = counted[0]

  for (let i = 1; i < counted.length; i += 1) {
    const date = counted[i]
    const gap = toDayNumber(date) - toDayNumber(previous)
    // A rest day bridges the gap; two or more days apart breaks the run.
    const bridged = gap === 2 && rest.has(fromDayNumber(toDayNumber(previous) + 1))
    if (gap === 1 || bridged) {
      const length = toDayNumber(date) - toDayNumber(runStart) + 1
      if (length > longest) {
        longest = length
        longestStart = runStart
        longestEnd = date
      }
    } else {
      runStart = date
    }
    previous = date
  }

  // The current run is the one that reaches the day being read, directly or
  // through a scheduled rest day. Anything older has already been broken.
  let current = 0
  if (opts.today) {
    const today = toDayNumber(opts.today)
    const last = toDayNumber(counted[counted.length - 1])
    const bridgedToday = today - last === 2 && rest.has(fromDayNumber(last + 1))
    if (last === today || last === today - 1 || bridgedToday) {
      let start = counted[counted.length - 1]
      for (let i = counted.length - 1; i > 0; i -= 1) {
        const gap = toDayNumber(counted[i]) - toDayNumber(counted[i - 1])
        const bridge = gap === 2 && rest.has(fromDayNumber(toDayNumber(counted[i - 1]) + 1))
        if (gap === 1 || bridge) start = counted[i - 1]
        else break
      }
      current = toDayNumber(counted[counted.length - 1]) - toDayNumber(start) + 1
    }
  }

  return {
    current,
    longest,
    longestRange: { from: longestStart, to: longestEnd },
    plannedRestDays,
  }
}

/** Minutes against the weekly target, which resets on the first day of the week. */
export function weeklyProgress(opts: {
  days: readonly SessionDay[]
  weekStart: string
  targetMinutes: number
}): { minutes: number; target: number; remaining: number; weekStart: string } {
  const target = Math.min(WEEKLY_GOAL.max, Math.max(WEEKLY_GOAL.min, opts.targetMinutes))
  const start = toDayNumber(opts.weekStart)
  let minutes = 0
  for (const [date, total] of minutesByDay(opts.days)) {
    const day = toDayNumber(date)
    if (day >= start && day < start + 7) minutes += total
  }
  return { minutes, target, remaining: Math.max(0, target - minutes), weekStart: opts.weekStart }
}
