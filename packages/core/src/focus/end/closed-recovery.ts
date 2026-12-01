/**
 * Session end while the app was closed (spec 08 file 16, AMB-1604). The end
 * time comes from the stored start, the wrap up is offered once inside twelve
 * hours, and nothing is ever dropped in silence.
 */

/** Rule 2: the wrap up is offered only for a session that ended inside this window. */
export const WRAP_UP_WINDOW_HOURS = 12

/** Rule 1: the end is computed from the stored start and the timer's own duration. */
export function endFromStored(startMs: number, durationSeconds: number): number {
  return startMs + durationSeconds * 1000
}

/** Rules 2 and 3: wrap up on open, or the journal only once the window has passed. */
export function openDecision(endedAtMs: number, nowMs: number): 'wrap-up' | 'journal-only' {
  const hours = (nowMs - endedAtMs) / 3_600_000
  return hours <= WRAP_UP_WINDOW_HOURS ? 'wrap-up' : 'journal-only'
}

/**
 * Rule 4: a clock change does not rewrite the session. The timer's own duration
 * is used whenever the device clock moved.
 */
export function durationAfterClockChange(input: {
  timerSeconds: number
  wallSeconds: number
  clockChanged: boolean
}): number {
  return input.clockChanged ? input.timerSeconds : input.wallSeconds
}

/** Rule 5: a start that was never persisted means the session is not recorded, and the app says so. */
export function unpersistedStart(): { recorded: false; notice: string } {
  return { recorded: false, notice: 'A session may have been lost.' }
}

/** Rule 6: the recovery notice asks, and keeping the session is the default. */
export function recoveryDefault(): 'keep' {
  return 'keep'
}

/** Rule 7: no missed session is ever deleted without being recorded. */
export function silentDeleteAllowed(): false {
  return false
}
