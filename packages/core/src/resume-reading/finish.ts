/**
 * RSM-005: a document can be marked finished by hand or automatically at the
 * optional line, and reopening resets nothing else.
 */
import { FINISH_PERCENT } from './types'

export interface FinishState {
  finished: boolean
  /** True when the finish came from the automatic line rather than the reader. */
  automatic?: boolean
}

export function finishDoc(): FinishState {
  return { finished: true }
}

export function reopenDoc(): FinishState {
  // Rule 3: reopening does not reset the position, the notes or anything else.
  return { finished: false }
}

/** Rule 1: the automatic line is optional, and it never overrides a manual reopen. */
export function autoFinish(
  percent: number,
  options: { enabled?: boolean; state?: FinishState } = {},
): FinishState {
  const state = options.state ?? { finished: false }
  if (!options.enabled) return state
  if (state.finished) return state
  return percent >= FINISH_PERCENT ? { finished: true, automatic: true } : state
}

export function bulkFinish(docIds: string[], finished: Set<string>, finish: boolean): Set<string> {
  const next = new Set(finished)
  for (const id of docIds) {
    if (finish) next.add(id)
    else next.delete(id)
  }
  return next
}

/** Rule 5: the state also has a text form. */
export function finishLabel(finished: boolean): {
  key: 'resume.finished' | 'resume.unfinished'
  params: Record<string, never>
} {
  return finished
    ? { key: 'resume.finished', params: {} }
    : { key: 'resume.unfinished', params: {} }
}
