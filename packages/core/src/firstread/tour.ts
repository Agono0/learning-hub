/**
 * Reader tour on demand (spec 18/49 WLC-007): five to seven steps, skippable, replayable from help.
 * Replay resets only the tour's own position; it never touches the reader's data.
 */
export const TOUR_STEPS = ['open', 'select', 'note', 'bookmark', 'ink', 'tools'] as const
export type TourStepId = (typeof TOUR_STEPS)[number]

export interface TourState {
  /** Index of the step shown, or null when the tour is not running. */
  step: number | null
  /** True after the last step or a skip, so help can show "replay". */
  finished: boolean
}

export const TOUR_IDLE: TourState = { step: null, finished: false }

/** Start or replay: only the tour position moves. */
export function startTour(): TourState {
  return { step: 0, finished: false }
}

export function nextStep(state: TourState): TourState {
  if (state.step === null) return state
  return state.step + 1 >= TOUR_STEPS.length
    ? { step: null, finished: true }
    : { step: state.step + 1, finished: false }
}

export function previousStep(state: TourState): TourState {
  if (state.step === null || state.step === 0) return state
  return { step: state.step - 1, finished: false }
}

/** Rule 2. */
export function skipTour(): TourState {
  return { step: null, finished: true }
}

/** Rule 3: arrow keys move, Escape skips. Returns the next state, or null for a key the tour ignores. */
export function tourKey(state: TourState, key: string, rtl: boolean): TourState | null {
  if (state.step === null) return null
  if (key === 'Escape') return skipTour()
  if (key === 'ArrowRight') return rtl ? previousStep(state) : nextStep(state)
  if (key === 'ArrowLeft') return rtl ? nextStep(state) : previousStep(state)
  return null
}
