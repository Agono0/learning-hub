/**
 * The free recall round, kept out of the page so the request body, the suggested wait and the gap
 * handoff can be read and tested without a browser (RPR-102, RPR-103).
 */

/**
 * The score request for one round. `history` is copied, not referenced: the page appends this
 * round's score after the send, and a shared array would let that append rewrite the body of the
 * round already in flight. Every round therefore carries the history it was scored with.
 */
export interface ScoreBody {
  action: 'score'
  passage: { text: string }
  recall: string
  history: number[]
}

export function scoreBody(passage: string, recall: string, history: readonly number[]): ScoreBody {
  return { action: 'score', passage: { text: passage }, recall, history: [...history] }
}

/**
 * The suggested wait between rounds: minutes below an hour, whole hours above it, rounded rather
 * than truncated so 90 minutes reads "2 h" and 45 minutes reads "45 min".
 */
export function suggestedWaitLabel(delayMinutes: number): string {
  return delayMinutes >= 60 ? `${Math.round(delayMinutes / 60)} h` : `${delayMinutes} min`
}

/** Whether the gap handoff shows, what it says, and whether it can be pressed. */
export interface HandoffState {
  visible: boolean
  label: string
  disabled: boolean
}

/**
 * The handoff button after a round. No gaps means no button at all; a completed send leaves the
 * button in place, relabelled and disabled, so the learner sees it landed; a new round resets
 * `sent`, which re-enables the handoff for that round's gaps.
 */
export function handoffState(params: {
  gapCount: number
  sent: boolean
  busy: boolean
}): HandoffState {
  const { gapCount, sent, busy } = params
  return {
    visible: gapCount > 0,
    label: sent
      ? 'Added to Elaborative Interrogation'
      : `Explain the ${gapCount} gap(s) (add to Elaborative Interrogation)`,
    disabled: busy || sent,
  }
}
