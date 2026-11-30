/**
 * What cancelling the global timer owes the server (spec 06/409).
 *
 * A focus session is settled when the focus block ends. Cancelling during the
 * break that follows must not PATCH it again: the minutes would be computed from
 * the break's remaining time and a completed session would be flipped to
 * "not completed".
 */
import { remainingSeconds, type FocusTimerState } from '@learning-hub/core/focus-timer'

export interface CancelSettlement {
  sessionId: number
  actualMinutes: number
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
  return { sessionId: Number(state.serverSessionId), actualMinutes }
}
