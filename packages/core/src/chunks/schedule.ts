/**
 * Part goals and scheduling (spec 18/61 TKN-002).
 *
 * A part gets a day, not a time: reading happens when the reader has a free hour, and a goal that says "Tuesday" is
 * honest about what it can promise. Days are day keys in the reader's own zone, computed by the platform
 * (`time-prefs/zone`), so a part due today is due on the day the reader is living in rather than the day UTC is in.
 */

import { addDaysToDayKey, dayKeyInZone, diffDayKeys } from '../time-prefs/zone'

export interface PartGoal {
  id: string
  name: string
  /** The day the part is due, as a `YYYY-MM-DD` key in the reader's zone. */
  dayKey: string
}

/** The reader's own today, which is what "overdue" is measured against. */
export function todayKey(instant: Date, timeZone: string, dayStartHour = 0): string {
  return dayKeyInZone(instant, timeZone, dayStartHour)
}

/**
 * Even spread: the parts in order across the days between the start and the end, both ends included. One part takes
 * the first day, and every part after it moves forward, so the last part lands on the last day.
 */
export function spreadEvenly(
  parts: ReadonlyArray<{ id: string; name: string }>,
  startDay: string,
  endDay: string,
): PartGoal[] {
  if (parts.length === 0) return []
  const span = Math.max(0, diffDayKeys(startDay, endDay))
  return parts.map((part, index) => {
    const offset = parts.length === 1 ? 0 : Math.round((index * span) / (parts.length - 1))
    return { id: part.id, name: part.name, dayKey: addDaysToDayKey(startDay, offset) }
  })
}

export function setTarget(goals: readonly PartGoal[], id: string, dayKey: string): PartGoal[] {
  return goals.map((goal) => (goal.id === id ? { ...goal, dayKey } : goal))
}

/** Parts whose day has passed. Today's part is not overdue yet, whatever the hour. */
export function overdue(goals: readonly PartGoal[], today: string): PartGoal[] {
  return goals.filter((goal) => diffDayKeys(goal.dayKey, today) > 0)
}

/**
 * The overdue line, with a count and the earliest day. It says how late the work is rather than only that it is late,
 * because "3 parts, the first from Tuesday" is something a reader can act on.
 */
export function overdueNotice(
  goals: readonly PartGoal[],
  today: string,
): { key: 'l6.chunks.overdue'; count: number; dayKey: string } | null {
  const late = overdue(goals, today)
  if (late.length === 0) return null
  const earliest = late.reduce(
    (min, goal) => (diffDayKeys(goal.dayKey, min) > 0 ? goal.dayKey : min),
    late[0]!.dayKey,
  )
  return { key: 'l6.chunks.overdue', count: late.length, dayKey: earliest }
}

/** The reminder a part's goal carries, keyed by its day so the reminder text names the day it is about. */
export function reminderFor(goal: PartGoal): { key: 'l6.chunks.reminder'; dayKey: string } {
  return { key: 'l6.chunks.reminder', dayKey: goal.dayKey }
}

/**
 * Where one part's goal stands today, in words: nothing when the day is still ahead, "due today" on
 * the day, and how many days late after it. A count rather than a flag, because "3 days late" is
 * something a reader can plan around and "overdue" is not.
 */
export function dueState(
  goal: PartGoal,
  today: string,
): { key: 'chunks.fold.overdue' | 'chunks.fold.dueToday' | null; daysLate: number } {
  const daysLate = diffDayKeys(goal.dayKey, today)
  if (daysLate > 0) return { key: 'chunks.fold.overdue', daysLate }
  if (daysLate === 0) return { key: 'chunks.fold.dueToday', daysLate }
  return { key: null, daysLate }
}
