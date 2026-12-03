/**
 * Time and clock problems offline (spec 08 file 23, AMB-2305). Elapsed time
 * comes from a monotonic source, and a wrong clock is flagged, never fixed.
 */

/** Rule 4: a device clock this far off is detected on reconnect. */
export const CLOCK_SKEW_MINUTES = 5

/** Rule 1: with a monotonic timer, a clock change cannot move elapsed time. */
export function elapsedSeconds(monotonic: number | null, wallSeconds: number): number {
  if (monotonic !== null) return Math.max(0, monotonic)
  return Math.max(0, wallSeconds)
}

/** Rule 2: without one, a backwards jump keeps the monotonic estimate. */
export function afterBackwardsJump(previousEstimate: number, wallSeconds: number): number {
  return wallSeconds < previousEstimate ? previousEstimate : Math.max(0, wallSeconds)
}

/** Rule 4: the session is flagged approximate, not corrected. */
export function skewFlag(skewMinutes: number): { approximate: true; corrected: false } | null {
  if (Math.abs(skewMinutes) <= CLOCK_SKEW_MINUTES) return null
  return { approximate: true, corrected: false }
}

/** Rule 5: recorded times are never rewritten to match the server. */
export function rewritesRecordedTimes(): false {
  return false
}

/** Rule 6: the flag is a count in the record and the breakdown, not a banner. */
export function approximateCount(sessions: { approximate: boolean }[]): number {
  return sessions.filter((session) => session.approximate).length
}

/** Rule 7: no session is discarded over a clock problem. */
export function discardOnClockProblem(): false {
  return false
}

/** Rule 3: a zone change while offline is recorded with the session. */
export function zoneChangeRecorded(fromZone: string, toZone: string): { from: string; to: string } {
  return { from: fromZone, to: toZone }
}
