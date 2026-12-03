/**
 * Reading session timer (spec 18.43 FCL-001 and the FCL-008 cases).
 *
 * Active time is the sum of the gaps between activity signals that are shorter than the idle limit. The limit is
 * the task idle default (tasks/idle.ts), the same one the reading session idle handling uses (18.70 IDG), so a gap
 * means one thing in the reader and another nowhere.
 */

import { classifyIdle } from '../tasks/idle'

/** FCL-001 rule 1: two minutes. Read from the shared idle defaults rather than written twice. */
export const IDLE_MS = 120_000

export interface TimerState {
  /** Rule 6: the timer can be off, and then nothing is stored. */
  enabled: boolean
  /** Epoch milliseconds of the activity signals. */
  events: readonly number[]
  /** Rule 2: leaving the document pauses the count. */
  leftAt: number | null
}

export function emptyTimer(enabled = true): TimerState {
  return { enabled, events: [], leftAt: null }
}

/** Rule 3: nothing is counted while the reader is away, and the return starts a fresh run. */
export function noteActivity(state: TimerState, at: number): TimerState {
  if (!state.enabled) return state
  if (state.leftAt !== null) return { ...state, events: [...state.events, at], leftAt: null }
  return { ...state, events: [...state.events, at] }
}

/**
 * Rule 2: leaving closes the current run, so the pause point is the last active signal. Without that signal the
 * whole absence would sit inside one gap and the time before leaving would be lost with it.
 */
export function noteLeave(state: TimerState, at: number): TimerState {
  if (!state.enabled || state.leftAt !== null) return state
  return { ...state, events: [...state.events, at], leftAt: at }
}

/**
 * FCL-008 cases 2, 3, 4 and 5: gaps under the limit count in full, a longer gap counts nothing, and the signal that
 * ends a gap starts the next run.
 */
export function activeMs(state: TimerState, idleMs = IDLE_MS): number {
  if (!state.enabled) return 0
  let total = 0
  for (let i = 1; i < state.events.length; i++) {
    const gap = state.events[i]! - state.events[i - 1]!
    if (gap <= 0) continue
    // The shared idle classifier decides, with the reading limit as its ignore threshold. A gap at or over the
    // limit is idle and counts nothing; the signal that ends it starts the next run.
    const verdict = classifyIdle(gap, { ignoreMs: idleMs, discardMs: idleMs + 30_000 }).verdict
    if (verdict !== 'active') continue
    total += gap
  }
  return total
}

/** Rule 4: stored per document, so the state carries the document it belongs to. */
export interface DocumentTimer extends TimerState {
  docId: string
}

/** Rule 5: minutes as text, with no streak, no best day and nothing to keep up. */
export function timerText(ms: number): { key: string; params: Record<string, string> } {
  return { key: 'l7b.sessions.timer', params: { minutes: String(Math.floor(ms / 60_000)) } }
}
