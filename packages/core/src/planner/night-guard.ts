/**
 * The late-night guard (spec 08 AMB-504). Pure rules: whether the one warning
 * belongs on this night, and what the app may ask after the user has pushed past
 * the stop time several nights running.
 *
 * The guard only ever appears before a new block. It never interrupts a session
 * that is already running (rule 4), it never asks twice on the same night
 * (rule 2), and it makes no health claims (rule 6) - the copy lives with the
 * sheet, not here.
 */

/** Rule 1: the stop time defaults to 23:30 local and is a setting. */
export const NIGHT_GUARD_DEFAULT_STOP_MINUTE = 23 * 60 + 30

/**
 * Before this hour the night is still the previous evening's: someone starting a
 * block at 00:20 is late for the night that began yesterday, not early for today.
 */
export const NIGHT_GUARD_MORNING_CUTOFF_MINUTE = 5 * 60

/** Rule 7: after three nights of overriding, the setting is offered once more. */
export const NIGHT_GUARD_OVERRIDE_RUN = 3

/** Rule 7: and then not again for thirty days. */
export const NIGHT_GUARD_FATIGUE_DAYS = 30

export interface NightGuardSettings {
  /** Local minutes from midnight. */
  stopMinute: number
  /** Rule 1: on by default, and the user can turn it off. */
  enabled: boolean
}

export const NIGHT_GUARD_DEFAULTS: NightGuardSettings = {
  stopMinute: NIGHT_GUARD_DEFAULT_STOP_MINUTE,
  enabled: true,
}

export interface NightGuardState {
  /** Local minutes since midnight, as the device clock reads them. */
  nowMinute: number
  /** The night this moment belongs to, as a local date key (YYYY-MM-DD). */
  nightKey: string
  settings: NightGuardSettings
  /** The night the warning was last shown for, if it ever was. */
  lastShownNight?: string | null
  /** A block is already running, so the guard stays out of the way (rule 4). */
  sessionRunning?: boolean
  /** Consecutive nights the user chose to start anyway (rule 7). */
  consecutiveOverrides?: number
  /** When the after-fatigue offer last appeared, ISO, if it has. */
  fatigueAskAt?: string | null
  /** The moment to measure the fatigue window from, ISO. Defaults to now. */
  nowIso?: string
}

export type NightGuardReason =
  'off' | 'session-running' | 'already-shown' | 'before-stop' | 'fatigued' | 'ask'

export interface NightGuardDecision {
  show: boolean
  reason: NightGuardReason
}

/**
 * True when the clock has passed the stop time, counting the hours after
 * midnight up to the morning cutoff as the same night. A stop time after
 * midnight (say 00:30) works the same way: the window opens at that minute.
 */
export function isPastStopTime(nowMinute: number, stopMinute: number): boolean {
  const now = ((nowMinute % 1440) + 1440) % 1440
  const stop = ((stopMinute % 1440) + 1440) % 1440
  if (now >= stop) return true
  return now < NIGHT_GUARD_MORNING_CUTOFF_MINUTE
}

/**
 * The guard's answer for this moment. One warning per night, nothing while a
 * block runs, and the fatigue rule asks once more after three overrides, then
 * stays quiet for thirty days.
 */
export function nightGuardDecision(state: NightGuardState): NightGuardDecision {
  if (!state.settings.enabled) return { show: false, reason: 'off' }
  if (state.sessionRunning) return { show: false, reason: 'session-running' }
  if (state.lastShownNight === state.nightKey) return { show: false, reason: 'already-shown' }
  if (!isPastStopTime(state.nowMinute, state.settings.stopMinute)) {
    return { show: false, reason: 'before-stop' }
  }
  const overrides = state.consecutiveOverrides ?? 0
  if (overrides >= NIGHT_GUARD_OVERRIDE_RUN) {
    return {
      show: !fatigueWindowOpen(state.fatigueAskAt, state.nowIso),
      reason: fatigueWindowOpen(state.fatigueAskAt, state.nowIso) ? 'fatigued' : 'ask',
    }
  }
  return { show: true, reason: 'ask' }
}

/**
 * True while the thirty days after the last after-fatigue offer are still
 * running. A missing or unreadable date means the window is not open yet, so the
 * offer is allowed - the user should not be asked twice because a date was lost.
 */
export function fatigueWindowOpen(
  fatigueAskAt: string | null | undefined,
  nowIso?: string,
): boolean {
  if (!fatigueAskAt) return false
  const asked = Date.parse(fatigueAskAt)
  if (Number.isNaN(asked)) return false
  const now = nowIso ? Date.parse(nowIso) : Date.now()
  if (Number.isNaN(now)) return false
  return now - asked < NIGHT_GUARD_FATIGUE_DAYS * 24 * 60 * 60 * 1000
}

/**
 * The counter after one more night. Choosing to start anyway adds one; closing
 * the night without overriding resets it, so the rule counts a run and not a
 * lifetime of late nights (rule 7).
 */
export function nextOverrideRun(previous: number, startedAnyway: boolean): number {
  return startedAnyway ? previous + 1 : 0
}
