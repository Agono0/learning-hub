/**
 * Which calendar day a task's completion belongs to (#3143, and the rule #2593 wrote for the
 * finish-day handler).
 *
 * `doneAt` is an instant (RFC 3339). The day it belongs to is a calendar day where the reader is, so
 * comparing the instant's own `YYYY-MM-DD` prefix with a day key answers a UTC question instead: in
 * Cairo a task finished at 00:30 local is stamped `…T22:30Z` on the day before, and west of UTC the
 * same comparison counts the next day's early hours as today's.
 *
 * The day keys it is compared against (`due`, the day the close-out runs for) are plain calendar
 * days, so the boundary is local midnight. `calendar.day-start-hour` is deliberately not applied: the
 * task list writes `due` as a plain calendar day, and shifting one side of that comparison would
 * leave a completion on a different day from the task it completes. That is the decision recorded in
 * #3143.
 */
import { dayKeyInZone } from '../time-prefs/zone'

/** The `YYYY-MM-DD` day a completion instant falls on in `zone`; null when there is no instant. */
export function doneDayInZone(doneAt: string | null | undefined, zone: string): string | null {
  if (doneAt === null || doneAt === undefined || doneAt === '') return null
  const at = new Date(doneAt)
  if (Number.isNaN(at.getTime())) return null
  return dayKeyInZone(at, zone)
}
