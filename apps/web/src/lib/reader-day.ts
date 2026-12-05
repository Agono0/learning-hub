'use client'

/**
 * The reader's own calendar day (#3143).
 *
 * `new Date().toISOString().slice(0, 10)` is the UTC day, and it is a different day from the
 * reader's whenever their offset is not zero: in Cairo (UTC+2, UTC+3 in summer) everything between
 * local midnight and 02:00 or 03:00 was filed as yesterday. The task surfaces compare that key
 * against `due`, which is written as a plain calendar day, and against completions, so the "today"
 * of /tasks, projects, tags and finish-day was a UTC day wearing a local label.
 *
 * No day-start hour, on purpose: `due` is a plain calendar day and every one of these surfaces
 * compares against that same field, so honouring `calendar.day-start-hour` here would put a
 * completion on a different day from the task it completes. The decision is recorded in #3143.
 */
import { dayKeyInZone, FALLBACK_ZONE } from '@learning-hub/core/time-prefs/zone'

/** The zone the reader's device reports, or UTC when it will not say. */
export function readerZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || FALLBACK_ZONE
  } catch {
    return FALLBACK_ZONE
  }
}

/** Today as the reader's calendar day, `YYYY-MM-DD`. */
export function readerToday(now: Date = new Date()): string {
  return dayKeyInZone(now, readerZone())
}
