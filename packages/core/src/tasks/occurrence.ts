/**
 * Completing one occurrence of a repeating task, idempotent on a day key
 * (spec 19/01 PLN-101 rule 7).
 *
 * AS-BUILT: `repeat.ts` computes the next date (`nextDueAfter`) for the three
 * anchors (scheduled, completion, postponed), clamps month ends and rolls past
 * skip dates. What was missing is the rule that completing the SAME occurrence on
 * the same day twice (a double tap, a retry after a dropped response, two devices)
 * produces ONE next occurrence. The state below is the minimum a caller must
 * persist: the due day of the occurrence now open and the day it was last
 * completed. Pure, no clock: the caller passes the completion day key.
 */
import { nextDueAfter, type RepeatCfg } from './repeat'

export interface OccurrenceState {
  /** Due day of the occurrence that is open now. */
  dueDay: string
  /** Day key of the last completion that produced the current `dueDay`, or null. */
  completedOn: string | null
  /** Due day that completion closed, so a repeat of the same completion can be recognised. */
  completedDueDay: string | null
}

export type CompleteResult =
  /** The repeat ended: no next occurrence. */
  | { kind: 'ended'; state: OccurrenceState }
  /** A new occurrence was opened. */
  | { kind: 'advanced'; state: OccurrenceState; next: string }
  /** This exact completion was already applied; nothing changed (rule 7). */
  | { kind: 'duplicate'; state: OccurrenceState }

/**
 * Complete the open occurrence on `completedOn`. A second call for the same
 * occurrence and the same day returns `duplicate` and the unchanged state, so a
 * double completion never creates two occurrences.
 */
export function completeOccurrence(
  cfg: RepeatCfg,
  state: OccurrenceState,
  completedOn: string,
): CompleteResult {
  // The open occurrence is the one AFTER a completion, so a repeat of the same
  // completion arrives with `completedDueDay` already set to the closed due day.
  if (state.completedOn === completedOn && state.completedDueDay !== null) {
    return { kind: 'duplicate', state }
  }
  const next = nextDueAfter(cfg, state.dueDay, completedOn)
  const closed: OccurrenceState = {
    dueDay: next ?? state.dueDay,
    completedOn,
    completedDueDay: state.dueDay,
  }
  if (next === null) return { kind: 'ended', state: closed }
  return { kind: 'advanced', state: closed, next }
}

/** A repeating task always has a date: a new one starts today unless a start date is given (rule 6). */
export function initialDueDay(startDate: string | null | undefined, today: string): string {
  return startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate) ? startDate : today
}
