/**
 * Habit schedules (AMB-300).
 *
 * Four schedule types: daily, a set of weekdays, a number of times per week, and
 * every N days. A target carries a unit (count, minutes, pages) and a value; a
 * habit with no target is done when it is checked. A paused habit never breaks a
 * streak and never shows as missed, and the week starts on the day the user's
 * locale says, Monday by default.
 *
 * The schedule only answers one question: is this habit due on this local date.
 * History is never rewritten when a schedule changes, so the caller passes the
 * schedule that was in force for the date it asks about.
 */

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type HabitSchedule =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: Weekday[] }
  | { kind: 'times-per-week'; times: number }
  | { kind: 'every-n-days'; every: number; anchorDate: string }

export type TargetUnit = 'count' | 'minutes' | 'pages'

export interface HabitTarget {
  unit: TargetUnit
  /** 1 to 1,000. */
  value: number
}

export const TARGET_RANGE = { min: 1, max: 1_000 } as const
export const TIMES_PER_WEEK_RANGE = { min: 1, max: 7 } as const
export const EVERY_N_DAYS_RANGE = { min: 2, max: 30 } as const

function dayNumber(date: string): number {
  return Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000)
}

/** The local weekday of a date, with Monday as 0 and Sunday as 6. */
export function mondayFirstWeekday(date: string): Weekday {
  const js = new Date(`${date}T00:00:00Z`).getUTCDay()
  return ((js + 6) % 7) as Weekday
}

/** The start of the week containing a date, for the user's chosen first day. */
export function weekStart(date: string, firstDay: Weekday): string {
  const offset = (mondayFirstWeekday(date) - firstDay + 7) % 7
  const start = dayNumber(date) - offset
  return new Date(start * 86_400_000).toISOString().slice(0, 10)
}

/** True when the habit is scheduled on this date. */
export function isDue(
  schedule: HabitSchedule,
  date: string,
  opts: { weekStartDay?: Weekday } = {},
): boolean {
  switch (schedule.kind) {
    case 'daily':
      return true
    case 'weekdays': {
      const firstDay = opts.weekStartDay ?? 0
      const weekday = (mondayFirstWeekday(date) - firstDay + 7) % 7
      return schedule.days.includes(weekday as Weekday)
    }
    case 'times-per-week': {
      // Every day is a candidate: the user picks which days, and the week total
      // is what matters, so nothing is ever "missed" by the schedule itself.
      const times = Math.min(
        TIMES_PER_WEEK_RANGE.max,
        Math.max(TIMES_PER_WEEK_RANGE.min, schedule.times),
      )
      return times > 0
    }
    case 'every-n-days': {
      const every = Math.min(
        EVERY_N_DAYS_RANGE.max,
        Math.max(EVERY_N_DAYS_RANGE.min, schedule.every),
      )
      const diff = dayNumber(date) - dayNumber(schedule.anchorDate)
      return diff >= 0 && diff % every === 0
    }
  }
}

/** True when the habit is paused on this date; a paused day is never missed (rule 3). */
export function isPaused(pause: { from: string; to: string } | null, date: string): boolean {
  if (pause === null) return false
  return date >= pause.from && date <= pause.to
}

/** The due days in a range, skipping paused days. */
export function dueDays(
  schedule: HabitSchedule,
  opts: {
    from: string
    to: string
    pause?: { from: string; to: string } | null
    weekStartDay?: Weekday
  },
): string[] {
  const out: string[] = []
  const end = dayNumber(opts.to)
  for (let day = dayNumber(opts.from); day <= end; day += 1) {
    const date = new Date(day * 86_400_000).toISOString().slice(0, 10)
    if (isPaused(opts.pause ?? null, date)) continue
    if (isDue(schedule, date, { weekStartDay: opts.weekStartDay })) out.push(date)
  }
  return out
}

/** A target is clamped to the allowed range; a habit with no target is null. */
export function habitTarget(target: HabitTarget | null): HabitTarget | null {
  if (target === null) return null
  return {
    unit: target.unit,
    value: Math.min(TARGET_RANGE.max, Math.max(TARGET_RANGE.min, Math.round(target.value))),
  }
}

/** A habit is done when checked, or when its target is reached, whichever is first. */
export function isComplete(opts: {
  checked: boolean
  target: HabitTarget | null
  progress?: number
}): boolean {
  if (opts.checked) return true
  if (opts.target === null) return false
  return (opts.progress ?? 0) >= habitTarget(opts.target)!.value
}
