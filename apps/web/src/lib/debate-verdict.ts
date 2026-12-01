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
