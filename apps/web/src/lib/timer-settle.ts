/**
 * What cancelling the global timer owes the server (spec 06/409).
 *
 * A focus session is settled when the focus block ends. Cancelling during the
 * break that follows must not PATCH it again: the minutes would be computed from
 * the break's remaining time and a completed session would be flipped to
 * "not completed".
 */
import { isFocusing, remainingSeconds, type FocusTimerState } from '@learning-hub/core/focus-timer'

export interface CancelSettlement {
  sessionId: number
  actualMinutes: number
  /** Tab switches counted in the block, so a stopped block keeps its count like a finished one. */
  leaks: number
}

export function cancelSettlement(
  state: FocusTimerState,
  now: Date = new Date(),
): CancelSettlement | null {
  if (!state.serverSessionId) return null
  const inFocus =
    state.phase === 'focusing' || (state.phase === 'paused' && !state.pausedPhaseWasBreak)
  if (!inFocus) return null
  const left = remainingSeconds(state, now)
  const actualMinutes = Math.max(0, state.plannedMinutes - Math.round(left / 60))
  return { sessionId: Number(state.serverSessionId), actualMinutes, leaks: state.leaks }
}

/**
 * Whether a tab switch counts as a leak right now. Only a focus block (running or paused inside
 * one) has leaks: a break is time off, so looking away during it is not a distraction.
 */
export function leakCounts(state: FocusTimerState): boolean {
  return isFocusing(state)
}

/**
 * A latch for a start that is still on its way to the server. The first caller enters; a second
 * press before the first one finishes is refused, so one press of Start makes one session row.
 */
export interface StartLatch {
  tryEnter(): boolean
  leave(): void
  readonly held: boolean
}

export function createStartLatch(): StartLatch {
  let held = false
  return {
    tryEnter() {
      if (held) return false
      held = true
      return true
    },
    leave() {
      held = false
    },
    get held() {
      return held
    },
  }
}
