/**
 * Due dates for readings (spec 18/50 RLE-003).
 *
 * A due date is a day, not a time, and it is a day in the reader's own zone: a reading due today is due on the day the
 * reader is living in. Overdue text names how many and how late, and the reminder carries the day it is about. A list
 * or a single document can carry one, and an entry can point at a course timetable row instead of inventing a date.
 */

import { dayKeyInZone, diffDayKeys } from '../time-prefs/zone'

export interface DueEntry {
  listId: string
  /** Null when the date is for the whole list rather than one reading. */
  docId: string | null
  dayKey: string
}

export function todayKey(instant: Date, timeZone: string, dayStartHour = 0): string {
  return dayKeyInZone(instant, timeZone, dayStartHour)
}

/** Sets or clears a due day. An empty string clears it rather than storing a date nobody chose. */
export function setDue(
  entries: readonly DueEntry[],
  listId: string,
  docId: string | null,
  dayKey: string | null,
): DueEntry[] {
  const rest = entries.filter((entry) => !(entry.listId === listId && entry.docId === docId))
  if (dayKey === null || dayKey.trim() === '') return rest
  return [...rest, { listId, docId, dayKey }]
}

/** The due day that applies to a document: its own first, then its list's. */
export function dueFor(entries: readonly DueEntry[], listId: string, docId: string): string | null {
  return (
    entries.find((entry) => entry.listId === listId && entry.docId === docId)?.dayKey ??
    entries.find((entry) => entry.listId === listId && entry.docId === null)?.dayKey ??
    null
  )
}

/** Entries whose day has passed. Today is not late, whatever the hour. */
export function overdue(entries: readonly DueEntry[], today: string): DueEntry[] {
  return entries.filter((entry) => diffDayKeys(entry.dayKey, today) > 0)
}

export function overdueText(
  entries: readonly DueEntry[],
  today: string,
): { key: 'l6.lists.overdue'; count: number; dayKey: string } | null {
  const late = overdue(entries, today)
  if (late.length === 0) return null
  const earliest = late.reduce(
    (min, entry) => (diffDayKeys(entry.dayKey, min) > 0 ? entry.dayKey : min),
    late[0]!.dayKey,
  )
  return { key: 'l6.lists.overdue', count: late.length, dayKey: earliest }
}

/** A due day taken from a course timetable row, so the list and the timetable cannot disagree. */
export function dueFromTimetable(row: { dayKey: string }): string {
  return row.dayKey
}

/** The reminder for a due day. */
export function reminderFor(entry: DueEntry): { key: 'l6.lists.reminder'; dayKey: string } {
  return { key: 'l6.lists.reminder', dayKey: entry.dayKey }
}
