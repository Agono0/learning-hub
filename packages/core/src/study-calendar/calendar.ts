/**
 * One read that says what the study calendar holds: per day, the cards due, the
 * timed sessions, the pairs that collide, and what was missed.
 *
 * The timeline had three separate answers to "what is on this day" - blocks by
 * estimate, an overdue list with no age, and a review forecast on another
 * screen - and none of them knew about the others. This module composes them
 * from one set of inputs so a surface cannot show a day that disagrees with
 * itself.
 *
 * Four rules:
 * - 1. A day's due count belongs to the day the card falls due, overdue cards
 *   included on their own day. Rolling them onto today would hide how far behind
 *   the pile is.
 * - 2. Only tasks that carry a time become sessions (see `blocks.ts`); the rest
 *   stay day blocks the caller already has.
 * - 3. Overlaps are reported, never repaired here. Moving work is the learner's
 *   decision, and a module that rescheduled on read would rewrite the plan every
 *   time a page loaded.
 * - 4. Every figure is recomputed from the inputs; nothing is stored, so two
 *   devices with the same inputs show the same calendar.
 */
import { clampDayStartHour } from '../time-prefs/zone'
import {
  bookedMinutes,
  findOverlaps,
  sessionsFromTasks,
  type DueTaskLike,
  type SessionOverlap,
  type TimedSession,
} from './blocks'
import { MAX_CALENDAR_DAYS, minuteOfStudyDay, studyDayKey, studyDayKeys } from './days'
import { sessionState, type SessionState } from './status'

/** Everything one calendar read is built from. */
export interface StudyCalendarInput {
  /** The instant the surface is being drawn. Passed in, never read here (rule 4). */
  now: Date
  /** The learner's IANA zone. The caller validates it first. */
  zone: string
  /** The hour a study day starts, 0 to 6. Out-of-range values are clamped like the settings are. */
  dayStartHour?: number
  /** How many days to lay out, 1 to `MAX_CALENDAR_DAYS`. */
  days?: number
  /**
   * First day of the range, as a day key. Defaults to the learner's today. A
   * surface that shows yesterday uses it to show the day work was missed on.
   */
  from?: string
  tasks: readonly DueTaskLike[]
  /** Due instants of unsuspended cards, as ISO strings. Unreadable rows are dropped, not guessed. */
  dueAt?: readonly string[]
}

/** One day of the calendar. */
export interface StudyCalendarDay {
  day: string
  /** Cards due on this study day, overdue ones on their own day (rule 1). */
  dueCount: number
  sessions: TimedSession[]
  overlaps: SessionOverlap[]
  /** Session id to its state, so a list can colour a row without recomputing. */
  states: Record<string, SessionState>
  /** Sessions on this day that are missed. */
  missedCount: number
  /** Minutes the timed sessions promise, overlaps counted once each. */
  plannedMinutes: number
  /** Minutes tracked on this day across those sessions. */
  trackedMinutes: number
  /** True when the day is before the learner's today. */
  past: boolean
}

/** The figures a header line needs, so a surface does not add them up itself. */
export interface StudyCalendarTotals {
  /** Cards due on the learner's today. */
  dueToday: number
  /** Cards due anywhere in the laid-out range. */
  dueInRange: number
  sessions: number
  missed: number
  overlaps: number
  plannedMinutes: number
}

/** The whole calendar. */
export interface StudyCalendar {
  /** The learner's study day at `now` (rule 1). */
  today: string
  /** Minutes since that day began. */
  nowMinute: number
  zone: string
  dayStartHour: number
  days: StudyCalendarDay[]
  totals: StudyCalendarTotals
}

/**
 * Cards per study day (rule 1). A row whose `due` does not parse is dropped:
 * counting it under a guessed day would move a review to a day it was never due.
 */
export function dueCountsByStudyDay(
  dueAt: readonly string[] | undefined,
  zone: string,
  dayStartHour = 0,
): Record<string, number> {
  const out: Record<string, number> = {}
  for (const iso of dueAt ?? []) {
    const at = new Date(iso)
    if (Number.isNaN(at.getTime())) continue
    const key = studyDayKey(at, zone, dayStartHour)
    out[key] = (out[key] ?? 0) + 1
  }
  return out
}

/** The calendar for the range starting at the learner's today. */
export function buildStudyCalendar(input: StudyCalendarInput): StudyCalendar {
  const dayStartHour = clampDayStartHour(input.dayStartHour ?? 0)
  const days = input.days ?? 30
  if (!Number.isInteger(days) || days < 1 || days > MAX_CALENDAR_DAYS) {
    throw new RangeError(`day count must be 1..${MAX_CALENDAR_DAYS}: ${days}`)
  }
  const today = studyDayKey(input.now, input.zone, dayStartHour)
  const nowMinute = minuteOfStudyDay(input.now, input.zone, dayStartHour)
  const keys = studyDayKeys(input.from ?? today, days)
  const inRange = new Set(keys)

  const allSessions = sessionsFromTasks(input.tasks, input.zone, dayStartHour)
  const dueCounts = dueCountsByStudyDay(input.dueAt, input.zone, dayStartHour)
  const overlaps = findOverlaps(allSessions).filter((o) => inRange.has(o.day))

  const out: StudyCalendarDay[] = keys.map((day) => {
    const sessions = allSessions.filter((s) => s.day === day)
    const states: Record<string, SessionState> = {}
    let missedCount = 0
    for (const session of sessions) {
      const state = sessionState(session, { today, nowMinute })
      states[session.id] = state
      if (state === 'missed') missedCount += 1
    }
    return {
      day,
      dueCount: dueCounts[day] ?? 0,
      sessions,
      overlaps: overlaps.filter((o) => o.day === day),
      states,
      missedCount,
      plannedMinutes: bookedMinutes(sessions),
      trackedMinutes: sessions.reduce((sum, s) => sum + s.trackedMinutes, 0),
      past: day < today,
    }
  })

  return {
    today,
    nowMinute,
    zone: input.zone,
    dayStartHour,
    days: out,
    totals: {
      dueToday: dueCounts[today] ?? 0,
      dueInRange: out.reduce((sum, d) => sum + d.dueCount, 0),
      sessions: out.reduce((sum, d) => sum + d.sessions.length, 0),
      missed: out.reduce((sum, d) => sum + d.missedCount, 0),
      overlaps: overlaps.length,
      plannedMinutes: out.reduce((sum, d) => sum + d.plannedMinutes, 0),
    },
  }
}
