/**
 * @file timezone.ts
 * @description One planning zone, many devices (spec 19, PLN-270 / PLN-275).
 *
 * The problem this file exists to prevent is subtle and daily: a phone in Tokyo and a
 * laptop in Cairo disagreeing about which day it is, so a streak breaks or a target is
 * counted twice. The rule is that the day boundary comes from the account's planning zone,
 * never from the device's own clock, and the device offset is kept beside the record for
 * diagnosis only.
 *
 * Everything here is pure and takes real zones, not fixed offsets: a test that mocks the
 * clock cannot see the thing that breaks, which is a zone whose offset changes under you.
 */
import { createTranslator } from '../i18n'

/**
 * How far a device clock may be from the server before we say so (PLN-275 rule 7,
 * `proposal`: 5 minutes). A warning, never a block: a person with a wrong clock still needs
 * to be able to work.
 */
export const CLOCK_DRIFT_BOUND_MINUTES = 5

/**
 * The offset a zone was on at a given instant, in minutes east of UTC (Cairo in January is
 * `120`). Named for its sign because `time-prefs` already exports a `zoneOffsetMinutes` that
 * goes the other way: minutes to add to a wall clock to reach UTC.
 */
export function zoneOffsetEastMinutes(instant: Date, timeZone: string): number {
  const name =
    new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
      .formatToParts(instant)
      .find((part) => part.type === 'timeZoneName')?.value ?? 'GMT'
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(name)
  if (!match) return 0
  const sign = match[1] === '-' ? -1 : 1
  return sign * (Number(match[2]) * 60 + Number(match[3]))
}

/** The calendar day an instant falls on in a zone, as `YYYY-MM-DD`. */
export function zoneDayKey(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant)
}

/**
 * The day key every device computes for the same instant (PLN-275 rule 6): the planning
 * zone's day, whatever the device thinks. Two devices in two zones get the same string.
 */
export function planningDayKey(instant: Date, planningZone: string): string {
  return zoneDayKey(instant, planningZone)
}

/** The offset the device's own clock is on, recorded beside a record for diagnosis only. */
export function deviceOffsetMinutes(instant: Date, deviceZone: string): number {
  return zoneOffsetEastMinutes(instant, deviceZone)
}

export interface RecordStamp {
  /** The instant, as ISO, unchanged. The record keeps its own time through sync (rule 3). */
  createdAt: string
  /** The planning zone's day for that instant: the same value on every device. */
  planningDay: string
  /** The device's offset when the record was made. Never used to compute a day. */
  deviceOffsetMinutes: number
}

/**
 * Stamp a record the way rule 2 asks: the planning zone decides the day, the device offset is
 * stored beside it, and neither device rewrites the other's record.
 */
export function recordStamp(instant: Date, planningZone: string, deviceZone: string): RecordStamp {
  return {
    createdAt: instant.toISOString(),
    planningDay: planningDayKey(instant, planningZone),
    deviceOffsetMinutes: deviceOffsetMinutes(instant, deviceZone),
  }
}

/** Do the device and the account disagree about which zone they are in? */
export function zonesDiffer(planningZone: string, deviceZone: string): boolean {
  return planningZone !== deviceZone
}

/**
 * The line that explains the difference (rule 4): why the app's day is not the phone's day.
 * Null when the two agree, because a line that always shows explains nothing.
 */
export function deviceZoneLine(
  planningZone: string,
  deviceZone: string,
  locale = 'en',
): string | null {
  if (!zonesDiffer(planningZone, deviceZone)) return null
  return createTranslator(locale).t('l26.tz.deviceLine', {
    device: deviceZone,
    planning: planningZone,
  })
}

export interface ClockDrift {
  /** Device clock minus server clock, in minutes. Positive means the device is ahead. */
  driftMinutes: number
  /** True when the drift is past the stated bound. */
  beyondBound: boolean
  /** The warning to show, or null when the clock is close enough. */
  warning: string | null
}

/**
 * Compare the device's clock with the server's (rule 7). This never blocks: it reports, and
 * the caller shows a line. A person whose clock is five minutes off still has work to do.
 */
export function clockDrift(
  serverNow: Date,
  deviceNow: Date,
  boundMinutes: number = CLOCK_DRIFT_BOUND_MINUTES,
  locale = 'en',
): ClockDrift {
  const driftMinutes = Math.round((deviceNow.getTime() - serverNow.getTime()) / 60_000)
  const beyondBound = Math.abs(driftMinutes) > boundMinutes
  return {
    driftMinutes,
    beyondBound,
    warning: beyondBound
      ? createTranslator(locale).t('l26.tz.drift', {
          minutes: Math.abs(driftMinutes),
          bound: boundMinutes,
        })
      : null,
  }
}
