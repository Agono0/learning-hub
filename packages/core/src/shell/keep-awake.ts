/**
 * Screen on and idle behavior during a session (AMB-1004).
 *
 * Keeping the screen awake is opt in per session and off by default. Idle time
 * comes from input inactivity only, never the camera or the microphone, and the
 * app offers a pause rather than taking one. Below 15 percent battery the screen
 * awake request is dropped with a reason the session chip shows. Idle detection
 * never runs in a focus lock session, because the lock already owns the
 * interaction model.
 */

/** Idle before the pause offer (rule 2). */
export const IDLE_PROMPT_AFTER_MS = 10 * 60_000

/** Dismissing the offer snoozes it this long (rule 3). */
export const IDLE_SNOOZE_MS = 15 * 60_000

/** Below this battery the screen awake request is dropped (rule 4). */
export const LOW_BATTERY_PERCENT = 15

/** Dim after this long without input while the screen is kept awake (rule 5). */
export const AWAKE_DIM_AFTER_MS = 60_000
export const AWAKE_DIM_LEVEL = 0.3

export const LOW_BATTERY_REASON_KEY = 'ambient.keep-awake.low-battery'

export interface KeepAwakeRequest {
  /** The user turned the per session setting on. */
  requested: boolean
  batteryPercent: number | null
  /** True while charging, when the platform reports it. */
  charging?: boolean
}

export type KeepAwakeDecision =
  | { allowed: true }
  | { allowed: false; reason: 'not-requested' | 'low-battery'; messageKey?: string }

/** Whether the app may ask the platform to keep the screen on. */
export function keepAwakeDecision(req: KeepAwakeRequest): KeepAwakeDecision {
  if (!req.requested) return { allowed: false, reason: 'not-requested' }
  const low =
    req.batteryPercent !== null && req.batteryPercent < LOW_BATTERY_PERCENT && !req.charging
  if (low) {
    return { allowed: false, reason: 'low-battery', messageKey: LOW_BATTERY_REASON_KEY }
  }
  return { allowed: true }
}

export interface IdlePromptRequest {
  /** Milliseconds since the last input. */
  idleMs: number
  focusLock: boolean
  /** A snooze set by dismissing an earlier offer. */
  snoozedUntilMs: number | null
  nowMs: number
}

/** Whether to offer a pause in place (rules 2, 3 and 6). */
export function idlePrompt(req: IdlePromptRequest): { show: boolean } {
  if (req.focusLock) return { show: false }
  if (req.snoozedUntilMs !== null && req.nowMs < req.snoozedUntilMs) return { show: false }
  return { show: req.idleMs >= IDLE_PROMPT_AFTER_MS }
}

/** Dismissing the offer snoozes it for fifteen minutes. */
export function snoozeUntil(nowMs: number): number {
  return nowMs + IDLE_SNOOZE_MS
}

/** Idle detection never uses the camera or the microphone (rule 2). */
export function idleUsesSensors(): { camera: false; microphone: false } {
  return { camera: false, microphone: false }
}

/** The screen dims a step after a minute of no input, while it is kept awake. */
export function awakeDimLevel(idleMs: number, keepAwakeActive: boolean): number {
  if (!keepAwakeActive) return 0
  return idleMs >= AWAKE_DIM_AFTER_MS ? AWAKE_DIM_LEVEL : 0
}
