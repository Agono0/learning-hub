/**
 * Wrap up for interrupted sessions (spec 08 file 16, AMB-1605). What actually
 * happened is recorded and said plainly, with no blame.
 *
 * Rules 1 and 4's numbers are not here. The checkpoint cadence is
 * `STATE_WRITE_INTERVAL_SECONDS` in `../interruption` and the sub-minute floor is
 * `MIN_SESSION_SECONDS` with `shouldDiscardSession` in `../session-record`, both
 * live and both tested there. A second copy of either number is how two screens
 * come to disagree about what counts as a session.
 */

/** Rule 3: interrupted time counts toward focus minutes but not toward completed sessions. */
export function countsTowardFocusMinutes(): true {
  return true
}

export function countsTowardCompletedSessions(): false {
  return false
}

/** Rule 5: the wrap up offers the remaining time as a new session, defaulting to no. */
export function continueOffer(remainingMinutes: number): { offered: boolean; default: 'no' } {
  return { offered: remainingMinutes > 0, default: 'no' }
}

/** Rule 6: three interruptions in a day earn one neutral note, once. */
export function repeatedInterruptionNote(interruptionsToday: number): string | null {
  if (interruptionsToday < 3) return null
  return 'Sessions have been interrupted a few times today. Power settings on this device may help.'
}

/** Rule 7: an interrupted session never triggers a streak message, and there is none to trigger. */
export function streakMessage(): null {
  return null
}

/** Rule 2: the two sentences in one place, so a panel can pick the one its locale says. */
export const WRAP_UP_WORDING = {
  interrupted: 'This session was interrupted.',
  complete: 'Session complete.',
} as const

/** Rule 2: the wrap up says what happened instead of claiming the session finished. */
export function wrapUpWording(interrupted: boolean): string {
  return interrupted ? WRAP_UP_WORDING.interrupted : WRAP_UP_WORDING.complete
}
