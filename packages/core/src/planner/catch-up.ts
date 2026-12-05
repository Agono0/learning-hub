/**
 * Missed study days and catch-up (spec 19.4, PLN-135). Pure rules: how much lesson time is behind, when it
 * would clear at the current and at a raised daily capacity, and when the offer may show again.
 *
 * Catch-up moves lesson minutes only and never touches a review date (rule 5). It never asks for more
 * than the per-day capacity (rule 2). Older minutes than 14 days are history, not work, and the offer says
 * so when it leaves some out (rule 1).
 */
import { addDayKeys } from '../planning-zones/index'
import { unfinishedMinutes, type CloseOutRecord, type DaySnapshot } from './close-out'

/** Rule 1 (proposal): only the newest 14 days count as backlog. */
export const BACKLOG_WINDOW_DAYS = 14

export interface Backlog {
  /** Unfinished lesson minutes inside the window. */
  minutes: number
  /** How many days contributed. */
  days: number
  /** True when older days had unfinished minutes that were left out of the sum. */
  excludedOlder: boolean
}

/**
 * Unfinished minutes since the last closed day, inside the window. A day the learner closed or skipped is
 * settled and not counted again. `today` is the current study day and is never part of the backlog.
 */
export function backlogMinutes(
  snapshots: readonly DaySnapshot[],
  records: readonly CloseOutRecord[],
  today: string,
): Backlog {
  const closed = records.filter((r) => r.status === 'closed').map((r) => r.dayKey)
  const lastClosed = closed.sort().at(-1) ?? ''
  const windowStart = addDayKeys(today, -BACKLOG_WINDOW_DAYS)
  let minutes = 0
  let days = 0
  let excludedOlder = false
  for (const s of snapshots) {
    if (s.dayKey >= today || s.dayKey <= lastClosed) continue
    const left = unfinishedMinutes(s)
    if (left === 0) continue
    if (s.dayKey < windowStart) {
      excludedOlder = true
      continue
    }
    minutes += left
    days += 1
  }
  return { minutes, days, excludedOlder }
}

export interface ClearingPlan {
  /** Day the backlog is cleared, or null when no spare time exists in the next year. */
  clearDate: string | null
  /** Study days used. */
  studyDays: number
  /** Minutes added per day for the first days, never above that day's spare capacity. */
  firstDays: { dayKey: string; minutes: number }[]
}

export interface ClearingInput {
  backlogMinutes: number
  /** First day catch-up can use (usually tomorrow). */
  startDay: string
  /** Planned lesson plus review minutes for each weekday (0 Sunday to 6). */
  plannedByWeekday: readonly number[]
  /** Minutes the learner can study per day. */
  capacity: number
  restDay: number | null
}

const HORIZON_DAYS = 365

function weekdayOf(key: string): number {
  return new Date(`${key}T00:00:00Z`).getUTCDay()
}

/** Spread the backlog over the next days, filling only the room left under the capacity each day. */
export function clearingPlan(input: ClearingInput): ClearingPlan {
  if (input.backlogMinutes <= 0) return { clearDate: null, studyDays: 0, firstDays: [] }
  let left = Math.round(input.backlogMinutes)
  const firstDays: ClearingPlan['firstDays'] = []
  let used = 0
  for (let i = 0; i < HORIZON_DAYS; i++) {
    const day = addDayKeys(input.startDay, i)
    const wd = weekdayOf(day)
    if (input.restDay !== null && wd === input.restDay) continue
    const room = Math.max(
      0,
      Math.round(input.capacity) - Math.round(input.plannedByWeekday[wd] ?? 0),
    )
    if (room === 0) continue
    const add = Math.min(room, left)
    used += 1
    if (firstDays.length < 14) firstDays.push({ dayKey: day, minutes: add })
    left -= add
    if (left <= 0) return { clearDate: day, studyDays: used, firstDays }
  }
  return { clearDate: null, studyDays: used, firstDays }
}

/**
 * Whole missed days in a row ending yesterday: a day counts when it had planned minutes and none done, or no
 * snapshot at all while the planner was not opened is NOT counted (no data is not a miss).
 */
export function missedDaysInARow(snapshots: readonly DaySnapshot[], today: string): number {
  const by = new Map(snapshots.map((s) => [s.dayKey, s]))
  let n = 0
  for (let i = 1; i <= BACKLOG_WINDOW_DAYS; i++) {
    const s = by.get(addDayKeys(today, -i))
    if (!s || s.plannedMinutes === 0 || s.doneMinutes > 0) break
    n += 1
  }
  return n
}

/**
 * May the offer show now? Never for under three missed days; after three or more, once a week
 * (rule 6, proposal). `lastOfferDay` is the day the learner last dismissed or answered the offer.
 */
export function offerAllowed(missed: number, lastOfferDay: string | null, today: string): boolean {
  if (missed < 3) return false
  if (!lastOfferDay) return true
  return today >= addDayKeys(lastOfferDay, 7)
}
