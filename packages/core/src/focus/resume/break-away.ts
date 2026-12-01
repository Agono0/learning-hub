/**
 * Interruption during a break (spec 08 file 29, AMB-2903). Away time is counted
 * on its own, a stale break ends, and a break never outruns its own length.
 */

/** Rule 4: a break interrupted this long ends instead of resuming. */
export const STALE_BREAK_MINUTES = 10

export interface BreakInterruption {
  /** Rule 1: the break state is kept and its countdown is held. */
  breakHeld: true
  /** Rule 2: away time is recorded apart from break time. */
  awaySeconds: number
  breakSeconds: number
  /** Rule 3 and rule 4: a long interruption ends the break. */
  ended: boolean
}

/** Rule 1, rule 2 and rule 4 in one step. */
export function interruptBreak(input: {
  breakSeconds: number
  awaySeconds: number
}): BreakInterruption {
  const away = Math.max(0, Math.floor(input.awaySeconds))
  return {
    breakHeld: true,
    awaySeconds: away,
    breakSeconds: Math.max(0, Math.floor(input.breakSeconds)),
    ended: away >= STALE_BREAK_MINUTES * 60,
  }
}

/** Rule 5: after a stale break the work timer is back where it was. */
export function workAfterStaleBreak(preBreakSeconds: number): { position: number; ready: true } {
  return { position: Math.max(0, preBreakSeconds), ready: true }
}

/** Rule 6: a break cut short by the app closing ends at the last recorded moment. */
export function breakEndedByClose(lastRecordedSeconds: number): number {
  return Math.max(0, lastRecordedSeconds)
}

/** Rule 7: break time never exceeds the break length chosen. */
export function breakSecondsWithin(breakSeconds: number, breakLengthMin: number | null): number {
  if (breakLengthMin === null) return Math.max(0, breakSeconds)
  return Math.min(Math.max(0, breakSeconds), breakLengthMin * 60)
}
