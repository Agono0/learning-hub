/**
 * The request body for a ruling on an open debate (DBA-101 rule 3). The text travels with the
 * request instead of being read from component state, so a studio save, which sets the ruling box
 * and submits in the same tick, sends the text just saved and not the previous state.
 */
export interface VerdictBody {
  action: 'submit_verdict'
  id: number | null
  verdict: string
}

export function verdictBody(debateId: number | null, text: string): VerdictBody {
  return { action: 'submit_verdict', id: debateId, verdict: text.trim() }
}

/**
 * The shortest ruling the page accepts, in trimmed characters (DBA-101 rule 4). Fourteen cannot be
 * submitted, fifteen can. Kept here so the gate and its test read the same number.
 */
export const MIN_VERDICT_LENGTH = 15

/** Whether a ruling is long enough to submit: trimmed length, so padding never counts. */
export function canSubmitVerdict(text: string): boolean {
  return text.trim().length >= MIN_VERDICT_LENGTH
}
