/**
 * @file review-voice-loop.ts
 * @description Whether a hands-free review loop still owns the card it started on (#5677).
 *
 * `/review` in commute mode reads a card aloud, listens for the answer, asks the grader and speaks
 * the verdict before it posts a grade. That is several seconds, and the person is free the whole
 * time: a grade key, a tap on the grade row, the queue moving on or the session ending all change
 * the world under a loop that captured its card when it started. Nothing about that later world is
 * in the loop's closure, which is how a spoken grade for one card used to land on another.
 *
 * The loop's authority is therefore a token plus the live card id, session state and grade-in-flight
 * flag, read at the moment of the write rather than remembered. `voiceLoopMayWrite` is that reading,
 * kept pure so the page can hold the values in refs and the tests can drive every way it says no.
 */

/** Everything the answer depends on, read fresh from the page just before the loop acts. */
export interface VoiceLoopTicket {
  /** The token the loop took when it started. */
  token: number
  /** The token that is live now. A newer loop, a card change or a finished session replaces it. */
  liveToken: number
  /** The card the loop captured and has been speaking about. */
  cardId: number
  /** The card on screen right now, or null when the queue has run out. */
  currentCardId: number | null
  /** The session is still running: started, and not finished. */
  sessionActive: boolean
  /** A grade is already in flight, so a second one would review the same card twice. */
  gradePending: boolean
}

/**
 * Whether the loop holding `token` may still act on the card it captured.
 *
 * Every clause is load-bearing. The token says no newer loop has taken over the screen; the card id
 * says the queue has not moved past this card; `sessionActive` says the person has not finished or
 * left; and `gradePending` says the manual path has not already committed this card. The manual
 * `commit` has always checked the last one. The voice path checked none of them, which is the
 * defect: a stale response merged onto whatever card was current, and the undo entry stored it.
 */
export function voiceLoopMayWrite(ticket: VoiceLoopTicket): boolean {
  return (
    ticket.token === ticket.liveToken &&
    ticket.cardId === ticket.currentCardId &&
    ticket.sessionActive &&
    !ticket.gradePending
  )
}
