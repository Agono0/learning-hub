/**
 * Mark as finished and reopen (spec 18.46 RSM-005).
 */

export interface DocState {
  docId: string
  percent: number
  finished: boolean
}

/** Rule 1: auto finish at 98 percent is optional, and off unless asked for. */
export const AUTO_FINISH_PERCENT = 98

export function markFinished(state: DocState, finished: boolean): DocState {
  // Rule 3: reopening resets nothing else. The position stays where it was.
  return { ...state, finished }
}

/** Rule 1, only when the reader turned it on. */
export function applyAutoFinish(state: DocState, enabled: boolean): DocState {
  if (!enabled || state.finished) return state
  return state.percent >= AUTO_FINISH_PERCENT ? { ...state, finished: true } : state
}

/** Rule 4: bulk action over the documents it is given, leaving the rest alone. */
export function bulkFinish(
  states: readonly DocState[],
  docIds: readonly string[],
  finished: boolean,
): DocState[] {
  const target = new Set(docIds)
  return states.map((s) => (target.has(s.docId) ? markFinished(s, finished) : s))
}

/** Rule 2: finished documents are hidden from continue and recent. */
export function visibleInContinue(states: readonly DocState[]): DocState[] {
  return states.filter((s) => !s.finished)
}
