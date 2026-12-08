/**
 * Where the sessions that never happened go next.
 *
 * A missed session is not a number to feel bad about; it is work that still has
 * to fit somewhere. The timeline could say "2 missed" and nothing else, which
 * left the learner to re-plan by hand, one drag at a time.
 *
 * The plan is a proposal, never a write: the caller shows it and the learner
 * accepts it. Five rules:
 * - 1. A move lands on the learner's today at the earliest, and never on a day
 *   before it - except that a session whose kept hour has already passed today
 *   starts tomorrow at that hour, because landing it on a time that has gone
 *   would leave it missed and the plan would offer the same move again.
 * - 2. A day can only take what its study hours still hold: the window's minutes
 *   minus the minutes already booked on it. A weekday with no study hours takes
 *   nothing.
 * - 3. Two sessions moved in one plan never land on the same free minutes: a day's
 *   remaining room shrinks as the plan uses it.
 * - 4. The hour is kept (see `move.ts`): a 10:00 session stays 10:00, only the day
 *   changes.
 * - 5. Nothing is dropped silently. A session with no room inside the horizon comes
 *   back in `leftOver`, and `hitHorizon` says the search stopped rather than ran
 *   out of days.
 */
import { addDaysToDayKey } from '../time-prefs/zone'
import { capacityMinutes, type StudyCapacity } from '../planner/capacity'
import { planWeekdayOf as weekdayOf } from '../planner/conflicts'
import { bookedMinutes, type TimedSession } from './blocks'
import { moveSessionToDay } from './move'

/** How far ahead a plan looks for room. A decision, not a property of the calendar. */
export const BACKLOG_HORIZON_DAYS = 14

/** The most days a caller may ask a plan to search. */
export const MAX_BACKLOG_HORIZON_DAYS = 90

export interface BacklogInput {
  /** Sessions that did not happen, in any order. */
  missed: readonly TimedSession[]
  /** Every session already on the calendar, so a move cannot land on booked minutes. */
  sessions: readonly TimedSession[]
  /** Study hours per weekday, Sunday first; `null` means the day holds nothing. */
  capacity: StudyCapacity
  /** The learner's today: the first day a move may land on (rule 1). */
  today: string
  /**
   * The minute of the day it is now, in the learner's zone (rule 1): a session whose kept hour is
   * already behind this moves to the next day instead of back onto a time that has gone.
   */
  nowMinute: number
  zone: string
  dayStartHour?: number
  /** Days to search from today, inclusive. Defaults to `BACKLOG_HORIZON_DAYS`. */
  horizonDays?: number
}

/** One session and the day it would move to. */
export interface BacklogMove {
  session: TimedSession
  toDay: string
  /** The ISO instant to write as the task's due value. */
  due: string
  /** The wall minute it keeps (rule 4), printed by `formatAppClock` wherever it is shown. */
  timeMinute: number
}

export interface BacklogPlan {
  moves: BacklogMove[]
  leftOver: TimedSession[]
  /** Days looked at, from today, inclusive. */
  searchedDays: number
  /** True when a session was left over because the search reached its limit (rule 5). */
  hitHorizon: boolean
  /** One plain sentence a surface can show as it stands. */
  message: string
}

function freeMinutesOf(
  day: string,
  capacity: StudyCapacity,
  booked: Map<string, TimedSession[]>,
): number {
  const window = capacity.hours[weekdayOf(day)] ?? null
  if (!window) return 0 // rule 2
  const held = bookedMinutes(booked.get(day) ?? [])
  return Math.max(0, capacityMinutes(window) - held)
}

/** The plan for `input.missed`, in the fixed order of the day they were missed. */
export function planBacklog(input: BacklogInput): BacklogPlan {
  const horizon = input.horizonDays ?? BACKLOG_HORIZON_DAYS
  if (!Number.isInteger(horizon) || horizon < 1 || horizon > MAX_BACKLOG_HORIZON_DAYS) {
    throw new RangeError(`horizon must be 1..${MAX_BACKLOG_HORIZON_DAYS}: ${horizon}`)
  }
  const dayStartHour = input.dayStartHour ?? 0
  const booked = new Map<string, TimedSession[]>()
  for (const session of input.sessions) {
    const list = booked.get(session.day) ?? []
    list.push(session)
    booked.set(session.day, list)
  }

  const days = Array.from({ length: horizon }, (_, i) => addDaysToDayKey(input.today, i))
  const missed = [...input.missed].sort(
    (a, b) =>
      (a.day < b.day ? -1 : a.day > b.day ? 1 : 0) ||
      a.startMinute - b.startMinute ||
      a.id.localeCompare(b.id),
  )

  const moves: BacklogMove[] = []
  const leftOver: TimedSession[] = []
  let hitHorizon = false

  for (const session of missed) {
    let placed = false
    for (const day of days) {
      if (day < input.today) continue // rule 1
      // Rule 1: today only holds a session whose kept hour is still ahead. At the hour itself the
      // session has not started yet, so today still holds it.
      if (day === input.today && session.startMinute < input.nowMinute) continue
      const free = freeMinutesOf(day, input.capacity, booked)
      // A zero-length session takes no minutes, so any day with room for anything holds it.
      const fits = session.minutes === 0 ? free > 0 : free >= session.minutes
      if (!fits) continue
      const move = moveSessionToDay(session, day, input.zone, dayStartHour)
      moves.push({ session, toDay: move.day, due: move.due, timeMinute: move.timeMinute })
      const list = booked.get(day) ?? []
      list.push(session)
      booked.set(day, list) // rule 3
      placed = true
      break
    }
    if (!placed) {
      leftOver.push(session)
      hitHorizon = true // rule 5: the scan ended without room
    }
  }

  return {
    moves,
    leftOver,
    searchedDays: days.length,
    hitHorizon,
    message: sentence(moves.length, missed.length, leftOver.length, days.length),
  }
}

function sentence(moved: number, total: number, left: number, searched: number): string {
  if (total === 0) return 'Nothing was missed.'
  if (left === 0) {
    return moved === 1
      ? 'The missed session fits on the next day with room.'
      : `All ${moved} missed sessions fit in the next ${searched} days.`
  }
  if (moved === 0) {
    return `No room for ${left} missed session${left === 1 ? '' : 's'} in the next ${searched} days.`
  }
  return `${moved} of ${total} missed sessions fit in the next ${searched} days; ${left} still need a day.`
}
