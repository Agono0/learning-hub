/**
 * Whether a focus block is in progress, asked of the one global timer (AMB-2900).
 *
 * The night guard suppresses itself while a block runs (its rule 1), and the planner is a different
 * page from the focus screen: it used to pass `sessionRunning={false}`, so that rule could never
 * fire and the guard could interrupt a session. This reads the same timer the focus screen writes,
 * rather than a second opinion about it.
 *
 * Paused counts as running in both its phases: the block is still open, it is just not counting.
 * `awaiting_break` does not: the focus block has ended and nothing is counting.
 */
import { isFocusing, type FocusTimerState } from '@learning-hub/core/focus-timer'

export function focusBlockRunning(state: FocusTimerState): boolean {
  if (isFocusing(state)) return true
  return state.phase === 'breaking' || (state.phase === 'paused' && state.pausedPhaseWasBreak)
}
