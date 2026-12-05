/**
 * Which calendar day a task belongs to, in the reader's zone (#3143).
 *
 * `doneAt` is an instant (RFC 3339). The day it belongs to is not its UTC prefix: for a reader in
 * Cairo (UTC+2, UTC+3 in summer) a task finished at 23:30 local is stamped 21:30Z the same date, and
 * one finished at 00:30 local is stamped 22:30Z on the date before. Comparing the prefix against the
 * day the reader is looking at puts the second completion on the wrong day, and finish-day is the
 * screen where that is visible.
 *
 * The day is the plain calendar day in the zone, with no day-start hour: `due` is written as a plain
 * calendar day and every task surface compares against that same field, so honouring
 * `calendar.day-start-hour` here would put a completion on a different day from the task it
 * completes. That is the decision recorded in #3143, not an omission.
 */
import { dayKeyInZone } from '../time-prefs/zone'

/** The `YYYY-MM-DD` day a completion instant falls on in `zone`; null when there is no instant. */
export function doneDayInZone(
  doneAt: string | null | undefined,
  zone: string,
): string | null {
  if (!doneAt) return null
  const at = new Date(doneAt)
  if (Number.isNaN(at.getTime())) return null
  return dayKeyInZone(at, zone)
}
