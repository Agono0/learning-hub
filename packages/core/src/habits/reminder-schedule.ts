/**
 * When the next habit reminder lands, and what happens when the zone moves
 * (spec 08 file 04, AMB-302 rule 7).
 *
 * The cue is a local clock time (minutes from local midnight), so the instant
 * it fires at is a function of the zone the device is in. When the user
 * travels, the next reminder is recomputed from the same local cue in the new
 * zone instead of drifting by the offset difference.
 */
import { addDaysToKey, type DateKey } from '../focus/stats-rules'

export interface ReminderScheduleInput {
  /** Cue time, minutes from local midnight. */
  cueMinutes: number
  /** Local date the reminder is for, YYYY-MM-DD. */
  localDate: DateKey
  /** Offset of the zone in force, minutes east of UTC (Cairo is 120). */
  offsetMinutes: number
  /** Now, as an ISO instant. */
  now: string
}

/** UTC instant of a local wall clock time on a local date. */
export function localWallClockInstant(
  localDate: DateKey,
  minutes: number,
  offsetMinutes: number,
): string {
  const midnightUtc = Date.parse(`${localDate}T00:00:00Z`) - offsetMinutes * 60_000
  return new Date(midnightUtc + minutes * 60_000).toISOString()
}

/**
 * Rule 7: the next reminder instant for a cue, in the zone given. A cue that
 * has already passed today moves to the same local time tomorrow, so a zone
 * change never fires a reminder in the past.
 */
export function nextReminderAt(input: ReminderScheduleInput): string {
  const candidate = localWallClockInstant(input.localDate, input.cueMinutes, input.offsetMinutes)
  if (Date.parse(candidate) > Date.parse(input.now)) return candidate
  const tomorrow = addDaysToKey(input.localDate, 1)
  return localWallClockInstant(tomorrow, input.cueMinutes, input.offsetMinutes)
}

/**
 * Rule 7: recompute after a zone change. `moved` is true when the offset
 * differs, which is what the caller uses to reschedule; the instant is always
 * the next one in the new zone.
 */
export function reminderAfterZoneChange(input: {
  cueMinutes: number
  localDate: DateKey
  previousOffsetMinutes: number
  offsetMinutes: number
  now: string
}): { moved: boolean; next: string } {
  return {
    moved: input.previousOffsetMinutes !== input.offsetMinutes,
    next: nextReminderAt({
      cueMinutes: input.cueMinutes,
      localDate: input.localDate,
      offsetMinutes: input.offsetMinutes,
      now: input.now,
    }),
  }
}

/** Rule 4: an exact alarm only when the user granted that capability. */
export type AlarmKind = 'exact' | 'inexact'

/**
 * Rule 4: pick the alarm kind for a reminder. Without the exact alarm
 * capability the reminder still goes out, on an inexact time, and nothing is
 * shown to the user about it, so a missing permission is never an error state.
 */
export function reminderAlarm(input: { exactAlarmsGranted: boolean; at: string }): {
  kind: AlarmKind
  at: string
  tellsTheUser: false
} {
  return {
    kind: input.exactAlarmsGranted ? 'exact' : 'inexact',
    at: input.at,
    tellsTheUser: false,
  }
}
