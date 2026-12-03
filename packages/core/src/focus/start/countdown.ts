/**
 * The countdown before the sound begins (spec 08 file 27, AMB-2701). Off by
 * default, at most ten seconds, and the timer never runs during it.
 */
import { COUNTDOWN_OPTIONS } from '../session'

/** Rule 7: never longer than this, so it cannot become a waiting screen. */
export const MAX_COUNTDOWN_SECONDS = 10

export interface CountdownState {
  /** False when the countdown is off, which is the default (rule 1). */
  active: boolean
  remaining: number
  /** Rule 3: a chime is a separate toggle, off unless chosen. */
  chime: boolean
}

/** Rule 1: only the three lengths the app offers, or off. */
export function beginCountdown(seconds: number, opts: { chime?: boolean } = {}): CountdownState {
  const allowed = (COUNTDOWN_OPTIONS as readonly number[]).includes(seconds) && seconds > 0
  const clamped = Math.min(Math.max(seconds, 0), MAX_COUNTDOWN_SECONDS)
  if (!allowed) return { active: false, remaining: 0, chime: false }
  return { active: true, remaining: clamped, chime: opts.chime === true }
}

/** Rule 2: any key or tap starts the session immediately. */
export function inputDuringCountdown(): { state: CountdownState; sessionStarted: true } {
  return { state: { active: false, remaining: 0, chime: false }, sessionStarted: true }
}

/** One second passes; at zero the countdown ends and the session begins. */
export function tick(state: CountdownState): CountdownState {
  if (!state.active) return state
  const remaining = Math.max(state.remaining - 1, 0)
  return { active: remaining > 0, remaining, chime: state.chime }
}

/** Rule 6: leaving the screen cancels the start and creates no session. */
export function leaveScreen(state: CountdownState): {
  state: CountdownState
  sessionCreated: false
} {
  return { state: { active: false, remaining: 0, chime: state.chime }, sessionCreated: false }
}

/** Rule 3: a sound only when the user chose the countdown chime. */
export function chimeAllowed(state: CountdownState): boolean {
  return state.active && state.chime
}

/** Rule 4: the timer does not run during the countdown, and its time is not part of the session. */
export function timerRuns(state: CountdownState): boolean {
  return !state.active
}

/** Rule 5: a screen reader hears the count as it changes, and nothing when it is off. */
export function liveAnnouncement(state: CountdownState): string | null {
  if (!state.active) return null
  return String(state.remaining)
}
