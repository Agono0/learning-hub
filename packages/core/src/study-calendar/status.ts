/**
 * What became of a session: done, running, missed, or still to come.
 *
 * A block that ended at 11:00 with nothing tracked is not "today's work"; it is
 * work that did not happen, and the timeline showed both the same way. The four
 * states are the whole vocabulary a surface needs to say that.
 *
 * Three rules:
 * - 1. A day before today is settled: any tracked time makes the session done,
 *   none makes it missed. It is never "running".
 * - 2. Today, the clock decides: before the start it is upcoming, inside it it is
 *   running, after the end it is done when time was tracked and missed when not.
 * - 3. A day after today is upcoming, whatever else is true of it.
 */
import { diffDayKeys } from '../time-prefs/zone'
import type { TimedSession } from './blocks'

/** The four things a session can be. */
export type SessionState = 'done' | 'running' | 'missed' | 'upcoming'

/** Where the learner is now, in their own study day. */
export interface NowContext {
  /** The learner's study day, from `studyDayKey`. */
  today: string
  /** Minutes since that day began, from `minuteOfStudyDay`. */
  nowMinute: number
}

/** The state of one session against `now` (rules 1-3). */
export function sessionState(session: TimedSession, now: NowContext): SessionState {
  if (session.day < now.today) return session.trackedMinutes > 0 ? 'done' : 'missed' // rule 1
  if (session.day > now.today) return 'upcoming' // rule 3
  if (now.nowMinute < session.startMinute) return 'upcoming'
  if (session.minutes > 0 && now.nowMinute < session.endMinute) return 'running'
  return session.trackedMinutes > 0 ? 'done' : 'missed' // rule 2
}

/** Whole days from `day` to `today`; 0 when the day is today or later. */
export function daysLate(day: string, today: string): number {
  const late = diffDayKeys(day, today)
  return late > 0 ? late : 0
}

/** The English word for a state. A surface that translates asks its catalog with the state as the key. */
export function sessionStateLabel(state: SessionState): string {
  switch (state) {
    case 'done':
      return 'Done'
    case 'running':
      return 'Now'
    case 'missed':
      return 'Missed'
    case 'upcoming':
      return 'Later'
  }
}
