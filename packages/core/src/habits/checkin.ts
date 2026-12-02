/**
 * Habit check-in, streak and repair (AMB-301).
 *
 * A day is complete when the habit is checked or its target is reached. The
 * streak counts consecutive scheduled days; unscheduled days neither add nor
 * break it. With the late night option on, a completion after local midnight but
 * before 3 AM counts for the previous day and the record says which day it
 * counted for. Repair is offered once per 30 days per habit, covers at most two
 * missed scheduled days and marks them repaired, never done. Unchecking within
 * 24 hours reverts the streak exactly; later it is recorded as an edit.
 *
 * The local date string is stored with the check-in, so a time zone change can
 * never rewrite which day a completion belongs to.
 */

export const LATE_NIGHT_END_HOUR = 3
export const REPAIR_COOLDOWN_DAYS = 30
export const REPAIR_MAX_DAYS = 2
export const UNCHECK_WINDOW_MS = 24 * 60 * 60 * 1_000

export type EntryState = 'done' | 'repaired' | 'skipped'

export interface HabitEntry {
  localDate: string
  state: EntryState
  /** Set when a late night completion counted for the previous day. */
  countedFor?: string
  createdAtMs?: number
}

function dayNumber(date: string): number {
  return Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000)
}

function shift(date: string, days: number): string {
  return new Date((dayNumber(date) + days) * 86_400_000).toISOString().slice(0, 10)
}

/** Which local day a completion belongs to, honouring the late night option. */
export function countedDate(opts: { localDate: string; localHour: number; lateNight: boolean }): {
  date: string
  lateNight: boolean
} {
  if (opts.lateNight && opts.localHour < LATE_NIGHT_END_HOUR) {
    return { date: shift(opts.localDate, -1), lateNight: true }
  }
  return { date: opts.localDate, lateNight: false }
}

export interface StreakInput {
  /** The days the habit was scheduled, in order. */
  scheduledDays: readonly string[]
  entries: readonly HabitEntry[]
  /** The local date the streak is read on; today itself may still be open. */
  today?: string
}

/** Consecutive scheduled days completed, counting repairs but never skips. */
export function habitStreak(input: StreakInput): {
  current: number
  longest: number
  repairedDays: string[]
} {
  const completed = new Set(
    input.entries
      .filter((entry) => entry.state === 'done' || entry.state === 'repaired')
      .map((entry) => entry.countedFor ?? entry.localDate),
  )
  const repairedDays = input.entries
    .filter((entry) => entry.state === 'repaired')
    .map((entry) => entry.countedFor ?? entry.localDate)
    .sort()

  const days = [...input.scheduledDays].sort()
  let longest = 0
  let run = 0
  for (const day of days) {
    if (completed.has(day)) {
      run += 1
      longest = Math.max(longest, run)
    } else {
      run = 0
    }
  }

  // The current run ends at the most recent completed scheduled day. Days after
  // it are allowed to be today (still open), but an earlier uncompleted day has
  // already broken the run.
  let current = 0
  const considered =
    input.today === undefined ? days : days.filter((day) => day <= (input.today as string))
  let lastCompleted = -1
  for (let i = considered.length - 1; i >= 0; i -= 1) {
    if (completed.has(considered[i])) {
      lastCompleted = i
      break
    }
  }
  if (lastCompleted >= 0) {
    const onlyOpenDayAfter = considered.slice(lastCompleted + 1).every((day) => day === input.today)
    if (onlyOpenDayAfter) {
      for (let i = lastCompleted; i >= 0; i -= 1) {
        if (completed.has(considered[i])) current += 1
        else break
      }
    }
  }

  // Rule 6: a streak never exceeds the scheduled days since the habit existed.
  const ceiling = days.length
  return {
    current: Math.min(current, ceiling),
    longest: Math.min(longest, ceiling),
    repairedDays,
  }
}

export interface RepairOffer {
  available: boolean
  maxDays: number
  reason: 'ok' | 'cooldown' | 'nothing-missed'
  days: string[]
}

/** The repair the habit may offer right now (rule 4). */
export function repairOffer(opts: {
  missedScheduledDays: readonly string[]
  lastRepairAtMs: number | null
  nowMs: number
}): RepairOffer {
  if (opts.missedScheduledDays.length === 0) {
    return { available: false, maxDays: REPAIR_MAX_DAYS, reason: 'nothing-missed', days: [] }
  }
  const inCooldown =
    opts.lastRepairAtMs !== null &&
    opts.nowMs - opts.lastRepairAtMs < REPAIR_COOLDOWN_DAYS * 24 * 60 * 60 * 1_000
  if (inCooldown) {
    return { available: false, maxDays: REPAIR_MAX_DAYS, reason: 'cooldown', days: [] }
  }
  return {
    available: true,
    maxDays: REPAIR_MAX_DAYS,
    reason: 'ok',
    days: [...opts.missedScheduledDays].sort().slice(0, REPAIR_MAX_DAYS),
  }
}

/** A repair marks the day repaired, never done (rule 4). */
export function applyRepair(days: readonly string[]): HabitEntry[] {
  return days
    .slice(0, REPAIR_MAX_DAYS)
    .map((localDate) => ({ localDate, state: 'repaired' as const }))
}

/** Unchecking within 24 hours reverts exactly; after that it is an edit (rule 5). */
export function uncheck(opts: { entry: HabitEntry; nowMs: number }): {
  reverted: boolean
  recordedAsEdit: boolean
  remove: boolean
} {
  const created = opts.entry.createdAtMs ?? 0
  if (opts.nowMs - created <= UNCHECK_WINDOW_MS) {
    return { reverted: true, recordedAsEdit: false, remove: true }
  }
  return { reverted: false, recordedAsEdit: true, remove: false }
}
