/**
 * Starting is never a commitment (spec 08 file 27, AMB-2706). A started
 * session can be discarded in one action, and nothing is counted.
 */

/** Rule 1: no confirmation is asked below two minutes. */
export const CONFIRM_ABOVE_SECONDS = 120

export interface DiscardContext {
  elapsedSeconds: number
  inRoom: boolean
  /** A focus lock block is running (AMB-1302). */
  lockRunning: boolean
  /** That block is strict, so it does not allow the discard. */
  lockStrict: boolean
}

export interface DiscardPlan {
  allowed: true
  confirmationNeeded: boolean
  /** Rule 2: nothing is written. */
  record: null
  plannerChange: null
  /** Rule 5: the user's own writing survives as an unattached note. */
  notes: 'unattached'
  /** Rule 7: nothing is counted anywhere. */
  counted: false
  /** Rule 4: the room is told only that the person left. */
  roomMessage: string | null
}

export interface DiscardRefused {
  allowed: false
  reason: string
}

/** Rule 1, rule 4 and rule 6 in one decision. */
export function discardPlan(context: DiscardContext): DiscardPlan | DiscardRefused {
  if (context.lockRunning && context.lockStrict) {
    return { allowed: false, reason: 'a strict focus lock block is running' }
  }
  return {
    allowed: true,
    confirmationNeeded: context.elapsedSeconds >= CONFIRM_ABOVE_SECONDS,
    record: null,
    plannerChange: null,
    notes: 'unattached',
    counted: false,
    roomMessage: context.inRoom ? 'Left the room.' : null,
  }
}

/** Rule 3: no streak, score or counter is affected, and the app keeps none of them. */
export function countersAffected(): [] {
  return []
}
