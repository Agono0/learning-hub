/**
 * Break reminders (spec 18.43 FCL-006). Off unless asked, quiet, and easy to put off.
 */

import { isQuietHours } from '../reminders'

/** Rule 1: off by default. */
export const BREAKS_DEFAULT_ENABLED = false
/** Rule 2: twenty to ninety minutes, clamped rather than refused. */
export const BREAK_MIN_MINUTES = 20
export const BREAK_MAX_MINUTES = 90

export interface BreakState {
  enabled: boolean
  intervalMinutes: number
  /** Rule 5: quiet hours come from the same place notifications do. */
  quietHours: { enabled: boolean; start: string; end: string }
  /** Rule 4: a snoozed reminder waits for this many minutes. */
  snoozedUntil: number | null
}

export const DEFAULT_BREAK_STATE: BreakState = {
  enabled: BREAKS_DEFAULT_ENABLED,
  intervalMinutes: 45,
  quietHours: { enabled: true, start: '22:00', end: '08:00' },
  snoozedUntil: null,
}

export function setIntervalMinutes(state: BreakState, minutes: number): BreakState {
  const clamped = Math.min(BREAK_MAX_MINUTES, Math.max(BREAK_MIN_MINUTES, Math.round(minutes)))
  return { ...state, intervalMinutes: clamped }
}

export interface BreakDecision {
  show: boolean
  reason?: 'off' | 'quiet_hours' | 'snoozed' | 'not_yet'
  /** Rule 3: a banner, never a modal, and rule 6 means it carries no sound. */
  kind: 'banner' | null
  sound: false
  key: string | null
}

/** Rules 1 to 5, in the order the reader would notice them. */
export function breakDue(state: BreakState, activeMs: number, now: Date): BreakDecision {
  if (!state.enabled) return { show: false, reason: 'off', kind: null, sound: false, key: null }
  // A value compared against the stored quiet-hours strings, never shown: it stays Latin.
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  if (
    state.quietHours.enabled &&
    isQuietHours(hhmm, state.quietHours.start, state.quietHours.end)
  ) {
    return { show: false, reason: 'quiet_hours', kind: null, sound: false, key: null }
  }
  if (state.snoozedUntil !== null && now.getTime() < state.snoozedUntil) {
    return { show: false, reason: 'snoozed', kind: null, sound: false, key: null }
  }
  if (activeMs < state.intervalMinutes * 60_000) {
    return { show: false, reason: 'not_yet', kind: null, sound: false, key: null }
  }
  return { show: true, kind: 'banner', sound: false, key: 'l7b.sessions.break' }
}

/** Rule 4: a snooze moves the reminder without turning it off. */
export function snooze(state: BreakState, now: Date, minutes = 10): BreakState {
  return { ...state, snoozedUntil: now.getTime() + minutes * 60_000 }
}
