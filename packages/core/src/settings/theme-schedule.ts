/**
 * Dark mode on a schedule (THM-002).
 *
 * "Follow the system" stays the default. A schedule is the second option: the
 * user names a wall-clock window for dark, in their own zone, and the app turns
 * dark inside it. Two things make that harder than a comparison:
 *
 * - The window is wall-clock, so the instant it starts moves with the zone. A
 *   schedule is therefore resolved against a zone id at the moment it is read,
 *   never stored as UTC, which is what makes it follow the user when they
 *   travel (rule 1).
 * - A manual override has to survive until the schedule next changes on its
 *   own, then hand control back (rule 2). So the resolver returns both the
 *   answer and the moment the answer would next change by itself.
 *
 * Nothing here touches the DOM or storage; the caller supplies `now` and the
 * zone, so every case in the tests is a plain function call.
 */

/** `HH:MM` in 24-hour wall clock, the form the settings rows store. */
export type ScheduleClockTime = string

export interface DarkSchedule {
  /** When dark begins, in the user's zone. */
  start: ScheduleClockTime
  /** When dark ends, in the user's zone. */
  end: ScheduleClockTime
}

/** 20:00 to 07:00: the common case, and the default the row offers. */
export const DEFAULT_DARK_SCHEDULE: DarkSchedule = { start: '20:00', end: '07:00' }

/** Minutes since local midnight, or null when the value is not a `HH:MM` time. */
export function parseClockTime(value: unknown): number | null {
  if (typeof value !== 'string') return null
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim())
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}

/** True when both ends of a schedule parse. A half-valid schedule is no schedule. */
export function isValidSchedule(schedule: unknown): schedule is DarkSchedule {
  if (!schedule || typeof schedule !== 'object') return false
  const { start, end } = schedule as DarkSchedule
  return parseClockTime(start) !== null && parseClockTime(end) !== null
}

/** A schedule the resolver can use: the stored one when valid, the default otherwise. */
export function normalizeSchedule(schedule: unknown): DarkSchedule {
  return isValidSchedule(schedule)
    ? { start: schedule.start, end: schedule.end }
    : { ...DEFAULT_DARK_SCHEDULE }
}

const FORMATTERS = new Map<string, Intl.DateTimeFormat>()

function formatter(timeZone: string): Intl.DateTimeFormat {
  const hit = FORMATTERS.get(timeZone)
  if (hit) return hit
  const made = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
  FORMATTERS.set(timeZone, made)
  return made
}

/** The zone's wall clock at an instant, as minutes since that day's midnight. */
export function minutesOfDay(at: Date, timeZone: string): number {
  const parts = formatter(timeZone).formatToParts(at)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? '0')
  return get('hour') * 60 + get('minute')
}

/** True when `minutes` falls inside a window that may wrap midnight. */
function insideWindow(minutes: number, start: number, end: number): boolean {
  if (start === end) return false // a zero-length window is never dark
  return start < end ? minutes >= start && minutes < end : minutes >= start || minutes < end
}

/** True when the schedule says dark right now, in that zone. */
export function isDarkAt(schedule: DarkSchedule, at: Date, timeZone: string): boolean {
  const start = parseClockTime(schedule.start)
  const end = parseClockTime(schedule.end)
  if (start === null || end === null) return false
  return insideWindow(minutesOfDay(at, timeZone), start, end)
}

/**
 * The next moment the schedule changes by itself, strictly after `at`.
 *
 * It walks forward a minute at a time for at most 26 hours and returns the
 * first minute whose inside/outside answer differs from now. That is honest
 * about daylight saving: on a spring-forward day the local time 02:30 does not
 * exist, and on a fall-back day it happens twice, and a wall-clock comparison
 * would be wrong on both. Minute granularity is the granularity of the setting.
 */
export function nextSwitch(schedule: DarkSchedule, at: Date, timeZone: string): Date {
  const start = parseClockTime(schedule.start)
  const end = parseClockTime(schedule.end)
  if (start === null || end === null || start === end) {
    // No schedule, no switch: report the same instant rather than invent one.
    return new Date(at.getTime())
  }
  const nowDark = insideWindow(minutesOfDay(at, timeZone), start, end)
  const step = 60_000
  const limit = at.getTime() + 26 * 60 * step
  const probe = new Date(Math.floor(at.getTime() / step) * step + step)
  for (; probe.getTime() <= limit; probe.setTime(probe.getTime() + step)) {
    if (insideWindow(minutesOfDay(probe, timeZone), start, end) !== nowDark) {
      return new Date(probe.getTime())
    }
  }
  return new Date(at.getTime())
}

/** A manual choice and when it was made. It holds until the next schedule change. */
export interface ThemeOverride {
  mode: 'light' | 'dark'
  at: Date
}

export interface ScheduledTheme {
  /** What the app should render now. */
  dark: boolean
  /** True when the answer comes from the override rather than the schedule. */
  overrideHeld: boolean
  /** When the schedule next changes by itself; equal to `at` when there is no schedule. */
  nextSwitch: Date
}

/**
 * The answer for a scheduled theme, with rule 2 applied: a manual choice holds
 * until the next schedule boundary, and the schedule takes over after it. An
 * override made after the boundary it would have crossed simply wins for this
 * window, which is the behaviour a person expects from a switch.
 */
export function resolveScheduledTheme(
  schedule: DarkSchedule,
  override: ThemeOverride | null,
  at: Date,
  timeZone: string,
): ScheduledTheme {
  const boundary = nextSwitch(schedule, at, timeZone)
  const fromSchedule = isDarkAt(schedule, at, timeZone)
  if (!override) return { dark: fromSchedule, overrideHeld: false, nextSwitch: boundary }
  // The override holds only until the first boundary after it was made. Once
  // that boundary has passed, the schedule is in charge again (rule 2), so the
  // window an override was made in is exactly the window it covers.
  const expiry = nextSwitch(schedule, override.at, timeZone)
  const held = override.at.getTime() <= at.getTime() && at.getTime() < expiry.getTime()
  if (!held) return { dark: fromSchedule, overrideHeld: false, nextSwitch: boundary }
  return { dark: override.mode === 'dark', overrideHeld: true, nextSwitch: boundary }
}
