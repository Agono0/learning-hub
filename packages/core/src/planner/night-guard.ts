/**
 * Late night guard (spec 08.05, AMB-504).
 *
 * After the learner's own stop time the app asks once before a new block starts, and offers to put
 * that block on tomorrow instead of pushing the learner to keep going. It is a nudge with an off
 * switch, not a rule: nothing here blocks a session, and no copy claims a health effect (rule 6).
 *
 * Three invariants the tests hold:
 * - The guard shows at most once per night, and never while a session is already running (rules 2, 4).
 * - The stop time is the learner's setting, defaults to 23:30 local, and the guard can be turned off
 *   (rule 1).
 * - Three overrides in a row earn one more question and then thirty quiet days (rule 7).
 */

/** The default stop time, as `HH:MM` in the learner's own zone (rule 1). */
export const DEFAULT_STOP_TIME = '23:30'

/** Nights in a row that earn the extra question before the guard goes quiet (rule 7). */
export const OVERRIDE_STREAK_LIMIT = 3

/** Days the guard stays quiet after the extra question is answered (rule 7). */
export const OVERRIDE_QUIET_DAYS = 30

/** What the learner set, and what the guard remembers about the last nights. */
export interface NightGuardPrefs {
  stopTime: string
  enabled: boolean
  /** Dates (YYYY-MM-DD) an exam window extended the stop time for (rule 5). */
  extendedDates?: string[]
  /** Nights in a row the learner chose "start anyway". */
  overridesInARow?: number
  /** Set when the guard is quiet until this date, inclusive. */
  quietUntil?: string | null
}

/** One commitment the next day already holds, named in the warning when there is one (rule 2). */
export interface NextCommitment {
  label: string
  startTime: string
}

export interface NightGuardInput {
  /** The learner's local time, as minutes from midnight. */
  nowMinute: number
  /** The local date, YYYY-MM-DD. */
  today: string
  prefs: NightGuardPrefs
  /** True while a focus session is running: the guard never interrupts one (rule 4). */
  sessionRunning: boolean
  /** True once the guard has already shown tonight (rule 2). */
  askedTonight: boolean
  nextCommitment?: NextCommitment | null
}

export type NightGuardReason =
  'off' | 'before-stop' | 'already-asked' | 'session-running' | 'quiet' | 'after-stop'

export interface NightGuardDecision {
  show: boolean
  reason: NightGuardReason
  /** The stop time in force tonight, extended by an exam window when one applies. */
  stopTime: string
  /**
   * The same stop time as a minute of the day. A surface formats this one, so its digits follow the
   * reader's numeral preference; `stopTime` is the plain value the rules and tests compare.
   */
  stopMinute: number
  /** The next day's first commitment, when one is known. */
  nextCommitment: NextCommitment | null
}

/** `HH:MM` to minutes from midnight, or null when the string is not a clock time. */
export function parseClock(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim())
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}

/** Minutes back to `HH:MM`. */
export function formatPlanClock(minutes: number): string {
  const wrapped = ((Math.round(minutes) % 1440) + 1440) % 1440
  return `${String(Math.floor(wrapped / 60)).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`
}

/**
 * True when the learner is past their stop time tonight. A stop time after midnight is handled: the
 * window wraps, so 00:30 is "after" at 01:00 and also at 23:45.
 */
export function isAfterStop(nowMinute: number, stopMinute: number): boolean {
  if (stopMinute < 12 * 60) {
    // A stop time just after midnight: the night runs from that minute until noon, so 23:00 is still
    // before a 00:30 stop and 01:00 is after it.
    return nowMinute >= stopMinute && nowMinute < 6 * 60
  }
  return nowMinute >= stopMinute
}

/** The stop time in force tonight: the setting, or the exam-window extension for a listed date. */
export function stopTimeFor(prefs: NightGuardPrefs, today: string): number {
  const base = parseClock(prefs.stopTime) ?? parseClock(DEFAULT_STOP_TIME)!
  if (prefs.extendedDates?.includes(today)) {
    // An extension moves the stop to 01:00 the following morning, which is later than any evening
    // stop; a post-midnight stop is read as its own night by isAfterStop.
    return parseClock('01:00')!
  }
  return base
}

/**
 * Decide whether the guard shows (rules 1, 2, 4, 7). Every early return names its reason so the
 * screen can stay quiet without guessing, and so a test can hold each one.
 */
export function nightGuardDecision(input: NightGuardInput): NightGuardDecision {
  const stopMinute = stopTimeFor(input.prefs, input.today)
  const stopTime = formatPlanClock(stopMinute)
  const nextCommitment = input.nextCommitment ?? null
  const base = { stopTime, stopMinute, nextCommitment }

  if (!input.prefs.enabled) return { ...base, show: false, reason: 'off' }
  if (input.sessionRunning) return { ...base, show: false, reason: 'session-running' }
  if (input.prefs.quietUntil && input.today <= input.prefs.quietUntil) {
    return { ...base, show: false, reason: 'quiet' }
  }
  if (input.askedTonight) return { ...base, show: false, reason: 'already-asked' }
  if (!isAfterStop(input.nowMinute, stopMinute))
    return { ...base, show: false, reason: 'before-stop' }
  return { ...base, show: true, reason: 'after-stop' }
}

/**
 * Record that the learner chose "start anyway" (rule 7). Three in a row sets a quiet date; the guard
 * asks once more on the third night (the caller shows it, then records the override here).
 */
export function afterOverride(prefs: NightGuardPrefs, today: string): NightGuardPrefs {
  const overridesInARow = (prefs.overridesInARow ?? 0) + 1
  const next: NightGuardPrefs = { ...prefs, overridesInARow }
  if (overridesInARow >= OVERRIDE_STREAK_LIMIT) {
    next.quietUntil = addPlanDays(today, OVERRIDE_QUIET_DAYS)
  }
  return next
}

/** Record that the learner took the guard's advice: the streak resets. */
export function afterAccept(prefs: NightGuardPrefs): NightGuardPrefs {
  return { ...prefs, overridesInARow: 0 }
}

/** YYYY-MM-DD plus days, in UTC so a month end cannot skip a day. */
export function addPlanDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const at = new Date(Date.UTC(y, m - 1, d + days))
  return at.toISOString().slice(0, 10)
}

/** A block the learner asked to move to tomorrow instead of starting now (rule 3). */
export interface BlockToMove {
  id: string
  minutes: number
}

export interface ScheduleForTomorrowResult {
  /** The block on tomorrow's plan, with the same id: a move, never a second copy (rule 3). */
  block: { id: string; date: string; minutes: number }
  /** Tonight's plan is closed by the same action (rule 3). */
  closeTonight: { date: string; closed: true }
}

export function scheduleForTomorrow(block: BlockToMove, today: string): ScheduleForTomorrowResult {
  return {
    block: { id: block.id, date: addPlanDays(today, 1), minutes: block.minutes },
    closeTonight: { date: today, closed: true },
  }
}

/** Extend the stop time for a date range, which is what an exam window asks for (rule 5). */
export function extendForDates(prefs: NightGuardPrefs, from: string, to: string): NightGuardPrefs {
  const dates = new Set(prefs.extendedDates ?? [])
  let cursor = from
  // A range is inclusive and bounded, so a bad input cannot fill the list.
  for (let i = 0; i < 366 && cursor <= to; i += 1) {
    dates.add(cursor)
    cursor = addPlanDays(cursor, 1)
  }
  return { ...prefs, extendedDates: [...dates].sort() }
}
