/**
 * Session end while the app was closed (spec 08 file 16, AMB-1604 rules 1 to 3).
 *
 * The rules stated here are the ones the app calls: the end of a session that
 * ended while the app was closed comes from the stored start and the timer's own
 * duration, never from when the app reopened; the wrap up is offered once inside
 * the window that follows that end; past the window the session is recorded and
 * left to the journal with no wrap up.
 *
 * Rules 4 to 7 of the same item are not statements here. Rule 4 (a clock change
 * does not rewrite the session) holds by construction: every duration used is the
 * timer's own, so no wall-clock reading decides an end. Rule 5 (a start that was
 * never persisted) describes the case with no stored session, which the caller's
 * empty-state path owns. Rules 6 and 7 (keeping the record is the default, and no
 * session is deleted in silence) are enforced where the record is written: the
 * caller records before it clears.
 */

/** Rules 2 and 3: the wrap up is offered only for a session that ended inside this window. */
const WRAP_UP_WINDOW_HOURS = 12

/** Rule 1: the end is computed from the stored start and the timer's own duration. */
export function endFromStored(startMs: number, durationSeconds: number): number {
  return startMs + durationSeconds * 1000
}

/** Rules 2 and 3: wrap up on open, or the journal only once the window has passed. */
export function openDecision(endedAtMs: number, nowMs: number): 'wrap-up' | 'journal-only' {
  const hours = (nowMs - endedAtMs) / 3_600_000
  return hours <= WRAP_UP_WINDOW_HOURS ? 'wrap-up' : 'journal-only'
}
