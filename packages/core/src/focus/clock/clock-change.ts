/**
 * When the device clock changes (spec 08 file 30, AMB-3003). The timer runs on
 * a monotonic clock, and a jump is noted, never corrected.
 */

/** Rule 3: a jump this large during a session earns a note on the record. */
export const JUMP_NOTE_MINUTES = 2

/** Rule 1: the timer takes elapsed time from the monotonic clock. */
export function timerSeconds(monotonicSeconds: number, wallSeconds: number): number {
  void wallSeconds
  return Math.max(0, monotonicSeconds)
}

/** Rule 2: the displayed clock follows the wall clock and may jump. */
export function displayedHour(wallDate: Date): number {
  return wallDate.getHours()
}

/** Rule 3: the note names that the clock changed and gives no cause. */
export function jumpNote(jumpMinutes: number): { kind: 'note'; text: string } | null {
  if (Math.abs(jumpMinutes) <= JUMP_NOTE_MINUTES) return null
  return { kind: 'note', text: 'The device clock changed during this session.' }
}

/** Rule 4: timestamps stay in the session's start zone. */
export function recordZone(startZone: string): string {
  return startZone
}

/** Rule 5: the time of day window is re-evaluated after a jump, so the scene may change once. */
export function windowsAfterJump(): { reevaluate: true; maxChanges: 1 } {
  return { reevaluate: true, maxChanges: 1 }
}

/** Rule 6: a backward jump never makes the timer negative or longer. */
export function timerAfterBackwardJump(previousSeconds: number): number {
  return Math.max(0, previousSeconds)
}

/** Rule 7: no session is discarded because of a clock jump. */
export function discardOnJump(): false {
  return false
}
