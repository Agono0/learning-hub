/**
 * Habit schedules and targets (spec 08 file 04, AMB-300). Pure date
 * rules on 'YYYY-MM-DD' local-date strings: no time zone is ever applied
 * here, so a zone change cannot move a past day (AMB-301 rule 7).
 */

/** 0 = Sunday .. 6 = Saturday, the JS getUTCDay order. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type HabitSchedule =
  | { type: 'daily' }
  | { type: 'weekdays'; days: Weekday[] }
  | { type: 'timesPerWeek'; times: number }
  /** `anchor` is the first due date; every n-th day after it is due. */
  | { type: 'everyNDays'; n: number; anchor: string }

export type TargetUnit = 'count' | 'minutes' | 'pages'

export interface HabitTarget {
  unit: TargetUnit
  value: number
}

/** First day of the week the user picked (AMB-300 rule 4): Monday by default. */
export type WeekStart = 0 | 1 | 6

const DAY_MS = 86_400_000
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** Parses a local date to a UTC midnight day number (no zone involved). */
export function dayNumber(date: string): number {
  return Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS)
}

export function dateFromDayNumber(n: number): string {
  return new Date(n * DAY_MS).toISOString().slice(0, 10)
}

export function shiftHabitDate(date: string, days: number): string {
  return dateFromDayNumber(dayNumber(date) + days)
}

export function weekdayOf(date: string): Weekday {
  return new Date(`${date}T00:00:00Z`).getUTCDay() as Weekday
}

/** First day of the habit week containing `date`, for the chosen week start. */
export function habitWeekStart(date: string, weekStart: WeekStart = 1): string {
  const back = (weekdayOf(date) - weekStart + 7) % 7
  return shiftHabitDate(date, -back)
}

/** Every date from `from` to `to` inclusive (empty when from > to). */
export function dateRange(from: string, to: string): string[] {
  const out: string[] = []
  for (let n = dayNumber(from); n <= dayNumber(to); n++) out.push(dateFromDayNumber(n))
  return out
}

/** Validation messages for a schedule (empty = valid), AMB-300 rule 1. */
export function validateSchedule(s: HabitSchedule): string[] {
  const errors: string[] = []
  if (s.type === 'weekdays') {
    if (s.days.length === 0) errors.push('Pick at least one weekday.')
    if (s.days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) errors.push('Unknown weekday.')
  } else if (s.type === 'timesPerWeek') {
    if (!Number.isInteger(s.times) || s.times < 1 || s.times > 7) {
      errors.push('Times per week must be 1 to 7.')
    }
  } else if (s.type === 'everyNDays') {
    if (!Number.isInteger(s.n) || s.n < 2 || s.n > 30) errors.push('Every N days must be 2 to 30.')
    if (!DATE_RE.test(s.anchor)) errors.push('A start date is required.')
  } else if (s.type !== 'daily') {
    errors.push('Unknown schedule type.')
  }
  return errors
}

/** A target is a unit and a whole value from 1 to 1,000 (AMB-300 rule 2). */
export function validateTarget(t: HabitTarget): string[] {
  const errors: string[] = []
  if (!['count', 'minutes', 'pages'].includes(t.unit)) errors.push('Unknown target unit.')
  if (!Number.isInteger(t.value) || t.value < 1 || t.value > 1000) {
    errors.push('Target must be a whole number from 1 to 1,000.')
  }
  return errors
}

/** True when the target is reached, so the day completes (AMB-301 rule 1). */
export function targetReached(target: HabitTarget | null, value: number): boolean {
  return target === null ? value > 0 : value >= target.value
}

/**
 * Whether a date is a scheduled day. `timesPerWeek` has no fixed days,
 * so it answers false here and is handled by weekly quota in the streak
 * and statistics code.
 */
export function isScheduledOn(s: HabitSchedule, date: string): boolean {
  switch (s.type) {
    case 'daily':
      return true
    case 'weekdays':
      return s.days.includes(weekdayOf(date))
    case 'everyNDays': {
      const diff = dayNumber(date) - dayNumber(s.anchor)
      return diff >= 0 && diff % s.n === 0
    }
    case 'timesPerWeek':
      return false
  }
}

/** Scheduled dates in [from, to] for the day-based types. */
export function scheduledDates(s: HabitSchedule, from: string, to: string): string[] {
  return dateRange(from, to).filter((d) => isScheduledOn(s, d))
}

/** A pause range, inclusive on both ends (AMB-304 rule 2). Null = not paused. */
export interface PauseRange {
  from: string
  to: string
}

export function isPaused(pause: PauseRange | null | undefined, date: string): boolean {
  return !!pause && date >= pause.from && date <= pause.to
}
