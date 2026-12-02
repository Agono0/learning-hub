/**
 * Part goals and scheduling (spec 18.61 TKN-002).
 *
 * A part gets a target day, and the even spread puts the parts across the days
 * the reader has. Days are day keys in the reader's own zone, so the caller
 * resolves "tomorrow" with `dayKeyInZone` and this module never does offset
 * arithmetic of its own.
 */

import { addDaysToDayKey, diffDayKeys, parseDayKey } from '../time-prefs/zone'

export interface PartSchedule {
  partId: string
  /** Day key, `YYYY-MM-DD`, in the reader's zone. */
  day: string
}

function assertDayKey(key: string): string {
  if (!parseDayKey(key)) throw new RangeError(`bad day key: ${key}`)
  return key
}

/**
 * Rule 1: the even spread. The last part lands on the last day, and the days
 * before it are shared out in order. More parts than days puts several parts
 * on one day rather than pushing past the end.
 */
export function spreadParts(
  parts: Array<{ id: string }>,
  fromDay: string,
  toDay: string,
): PartSchedule[] {
  assertDayKey(fromDay)
  assertDayKey(toDay)
  const days = Math.max(1, diffDayKeys(fromDay, toDay) + 1)
  return parts.map((part, index) => {
    const slot = Math.min(days - 1, Math.floor((index * days) / parts.length))
    return { partId: part.id, day: addDaysToDayKey(fromDay, slot) }
  })
}

export interface DueState {
  key: string | null
  params: Record<string, string>
  /** Negative when the day is still ahead. */
  daysLate: number
}

/** Rule 3: the overdue text, and it says how late rather than only that it is late. */
export function dueState(day: string, today: string): DueState {
  const daysLate = diffDayKeys(assertDayKey(day), assertDayKey(today))
  if (daysLate > 0)
    return { key: 'l7c.chunks.overdue', params: { days: String(daysLate) }, daysLate }
  if (daysLate === 0) return { key: 'l7c.chunks.dueToday', params: {}, daysLate }
  return { key: null, params: {}, daysLate }
}

/** Rule 5: what a reminder for a part points at, for the reminders module to carry. */
export function reminderTarget(partId: string): { kind: 'chunk-part'; id: string } {
  return { kind: 'chunk-part', id: partId }
}
