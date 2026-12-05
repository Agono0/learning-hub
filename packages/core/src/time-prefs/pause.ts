/**
 * Streak pause ranges (CAL-005).
 *
 * A pause is a date range the user declares ahead of time (travel, exams,
 * personal observance). During it the streak neither grows nor breaks and
 * the streak-saver channel stays silent.
 *
 * Rules kept here, in one place:
 * - Opt-in only. Nothing in this module reads a calendar, a location or a
 *   religious date to suggest a pause. The user creates it.
 * - Declared ahead: a pause cannot start before the day it is created, so
 *   nobody can paper over a break after the fact.
 * - Bounded and non-overlapping, so a pause cannot swallow the whole streak.
 */
import { addDaysToDayKey, diffDayKeys, parseDayKey } from './zone'

/** Longest single pause, in days. A proposal in the spec; one place to change it. */
export const MAX_PAUSE_DAYS = 60
/** Most pauses a user can hold at once, so the list stays reviewable. */
export const MAX_PAUSES = 24

export interface StreakPause {
  id?: number
  /** First paused day, inclusive, `YYYY-MM-DD`. */
  startDate: string
  /** Last paused day, inclusive. */
  endDate: string
  /** The day key the pause was created on. */
  createdDate: string
}

export type PauseProblem =
  'bad-date' | 'ends-before-start' | 'starts-in-past' | 'too-long' | 'overlaps' | 'too-many'

export type PauseCheck = { ok: true; pause: StreakPause } | { ok: false; problem: PauseProblem }

/** Validate a proposed pause against today and the pauses that already exist. */
export function checkNewPause(
  proposed: { startDate: string; endDate: string },
  todayKey: string,
  existing: readonly StreakPause[],
): PauseCheck {
  if (
    !parseDayKey(proposed.startDate) ||
    !parseDayKey(proposed.endDate) ||
    !parseDayKey(todayKey)
  ) {
    return { ok: false, problem: 'bad-date' }
  }
  if (proposed.endDate < proposed.startDate) return { ok: false, problem: 'ends-before-start' }
  // Retroactive pauses are refused: the day it is created is the earliest start.
  if (proposed.startDate < todayKey) return { ok: false, problem: 'starts-in-past' }
  if (diffDayKeys(proposed.startDate, proposed.endDate) + 1 > MAX_PAUSE_DAYS) {
    return { ok: false, problem: 'too-long' }
  }
  if (existing.length >= MAX_PAUSES) return { ok: false, problem: 'too-many' }
  for (const p of existing) {
    if (proposed.startDate <= p.endDate && proposed.endDate >= p.startDate) {
      return { ok: false, problem: 'overlaps' }
    }
  }
  return { ok: true, pause: { ...proposed, createdDate: todayKey } }
}

/** True when `dayKey` falls inside any pause. */
export function isPausedOn(dayKey: string, pauses: readonly StreakPause[]): boolean {
  return pauses.some((p) => dayKey >= p.startDate && dayKey <= p.endDate)
}

/** The pause covering `dayKey`, if any. */
export function pauseOn(dayKey: string, pauses: readonly StreakPause[]): StreakPause | null {
  return pauses.find((p) => dayKey >= p.startDate && dayKey <= p.endDate) ?? null
}

export interface PausedStreak {
  /** Consecutive active days ending at the last counted day. Paused days add nothing. */
  current: number
  /** True when `todayKey` is inside a pause: the chip shows "paused", not a number. */
  paused: boolean
  /** The day the pause ends, when paused. */
  pausedUntil: string | null
}

/**
 * The current streak with pauses applied.
 *
 * Walk back from today. A paused day is skipped (it neither counts nor
 * breaks). An active day adds one. A day with no activity that is not paused
 * ends the walk, except today itself, which is still open: not having
 * studied yet today does not break yesterday's streak.
 */
export function streakWithPauses(
  activeDays: ReadonlySet<string>,
  pauses: readonly StreakPause[],
  todayKey: string,
): PausedStreak {
  const todayPause = pauseOn(todayKey, pauses)
  let current = 0
  let key = todayKey
  // 4000 days is more than any real streak and keeps a bad input from looping forever.
  for (let i = 0; i < 4000; i++) {
    if (isPausedOn(key, pauses)) {
      key = addDaysToDayKey(key, -1)
      continue
    }
    if (activeDays.has(key)) {
      current += 1
    } else if (!(i === 0 && key === todayKey)) {
      break
    }
    key = addDaysToDayKey(key, -1)
  }
  return { current, paused: todayPause !== null, pausedUntil: todayPause?.endDate ?? null }
}

/** Whether the streak-saver reminder may fire on `dayKey` (silent inside a pause). */
export function streakSaverAllowed(dayKey: string, pauses: readonly StreakPause[]): boolean {
  return !isPausedOn(dayKey, pauses)
}
