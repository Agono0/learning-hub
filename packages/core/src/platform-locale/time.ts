/**
 * @file time.ts
 * @description Time and timezone rules (spec 25, PLAT-280, PLAT-666, PLAT-667, PLAT-669,
 * PLAT-670).
 *
 * Pure, no I/O. Storage is UTC instants; the device timezone renders at display time and never
 * enters storage (PLAT-280 rule 1, PLAT-666 rule 1). Duration math uses monotonic clocks so
 * smeared leap seconds never break intervals (PLAT-666 rule 2). Timezone rules come from the OS
 * tz database (PLAT-667 rule 1).
 */

/**
 * The schedule intent for a reminder: wall-clock intent (PLAT-280 rule 3). A reminder set for
 * 9 AM fires at 9 AM in whatever timezone the device is in at fire time. Stored as the wall
 * clock fields plus the timezone it was set in, so a timezone change re-resolves instead of
 * firing at a stale instant; recurrence rules belong to the reminders lane.
 */
export interface WallClockIntent {
  hour: number
  minute: number
  /** IANA timezone at set time, for display and auditing. */
  setTimezone: string
}

export function makeWallClockIntent(
  hour: number,
  minute: number,
  setTimezone: string,
): WallClockIntent | null {
  if (
    !Number.isInteger(hour) ||
    !Number.isInteger(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    setTimezone.length === 0
  ) {
    return null
  }
  return { hour, minute, setTimezone }
}

/**
 * Whether a stored value may keep a local wall string: never. Everything stores as a UTC
 * instant (PLAT-280 rule 1); future dates survive timezone changes as instants (PLAT-669
 * rule 4).
 */
export function localStringStorageAllowed(): false {
  return false
}

/** Future dates are valid and never rewritten (PLAT-669 rule 1). */
export function futureDateAllowed(): true {
  return true
}

/**
 * Compare instants for date sorting; future dates sort predictably like any other instant
 * (PLAT-669 rule 2).
 */
export function compareInstants(aMs: number, bMs: number): number {
  return aMs - bMs
}

/** Relative labels older than a week switch to absolute dates (PLAT-670 rule 2, proposal). */
export const RELATIVE_LABEL_CUTOFF_MS = 7 * 24 * 60 * 60 * 1000
/** Relative labels refresh on this timer while visible (PLAT-670 rule 1, proposal). */
export const RELATIVE_LABEL_REFRESH_MS = 60_000

export type TimeLabel = 'relative' | 'absolute'

/** Which label a timestamp gets at render time (PLAT-670 rule 2). Future instants stay relative. */
export function timeLabelKind(instantMs: number, nowMs: number): TimeLabel {
  if (!Number.isFinite(instantMs) || !Number.isFinite(nowMs)) return 'absolute'
  const age = nowMs - instantMs
  return age > RELATIVE_LABEL_CUTOFF_MS ? 'absolute' : 'relative'
}

/** Refresh timers run only while the view is visible (PLAT-670 rules 1 and 4). */
export function relativeLabelRefreshMs(visible: boolean): number | null {
  return visible ? RELATIVE_LABEL_REFRESH_MS : null
}

/** Whether a leap-second instant needs app-level handling: no, the OS and library own it. */
export function leapSecondsHandledByApp(): false {
  return false
}
