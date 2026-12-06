/**
 * Which day a task's completion belongs to (#2593).
 *
 * `doneAt` is an instant (`new Date().toISOString()`), and the day it belongs to is a calendar day
 * where the reader is. Comparing the instant's own `YYYY-MM-DD` prefix with a day key answers a UTC
 * question instead: in Cairo a task finished at 01:30 local is stamped `…T23:30Z` on the day before,
 * so the evening close-out left it out of "completed today"; west of UTC the same comparison counts
 * the next day's early hours as today's.
 *
 * The day keys this is compared against (`due`, the day the close-out runs for) are plain calendar
 * days, so the boundary is local midnight. The reader's `calendar.day-start-hour` is deliberately
 * not applied: the task list writes `due` as a plain calendar day, and shifting one side of that
 * comparison would leave the two surfaces on different days.
 */
import { dayKeyInZone } from '@learning-hub/core/time-prefs/zone'

/** True when `stamp` fell on `day` in `zone`. A task with no completion stamp is on no day. */
export function stampOnDay(stamp: string | null | undefined, day: string, zone: string): boolean {
  if (stamp === null || stamp === undefined || stamp === '') return false
  return dayKeyInZone(new Date(stamp), zone) === day
}
