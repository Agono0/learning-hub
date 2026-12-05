/**
 * Pausing for a long time (spec 08 file 17, AMB-1705). Paused time never
 * counts, and a long pause asks once without deciding anything.
 */

/** Rule 2: after this long paused, one prompt asks whether to resume or end. */
export const PAUSE_PROMPT_MINUTES = 30

/** Rule 6: a paused session found after this long is offered as end and keep. */
export const LONG_PAUSE_RECOVERY_HOURS = 12

/** Rule 1: paused time is never focus time. */
export function pausedTimeCounts(pausedSeconds: number): 0 {
  void pausedSeconds
  return 0
}

/** Rule 2 and rule 3: the prompt is a prompt, and ignoring it changes nothing. */
export function pausePrompt(pausedMinutes: number, alreadyShown: boolean): string | null {
  if (alreadyShown || pausedMinutes < PAUSE_PROMPT_MINUTES) return null
  return 'Paused for a while. Resume, or end the session.'
}

export function promptEndsSession(): false {
  return false
}

/** Rule 5: resuming keeps the remaining time exactly as it was. */
export function remainingAfterResume(remainingSeconds: number): number {
  return Math.max(0, remainingSeconds)
}

/** Rule 6: the recovery offer keeps the focused time by default. */
export function longPauseRecovery(
  hoursPaused: number,
): { offer: 'end-and-keep'; default: 'keep' } | null {
  if (hoursPaused < LONG_PAUSE_RECOVERY_HOURS) return null
  return { offer: 'end-and-keep', default: 'keep' }
}

/** Rule 4: a pause across midnight is recorded with its interval. */
export function pauseInterval(
  startedMs: number,
  endedMs: number,
): { fromMs: number; toMs: number; seconds: number } {
  return {
    fromMs: startedMs,
    toMs: endedMs,
    seconds: Math.max(0, Math.round((endedMs - startedMs) / 1000)),
  }
}

/** Rule 7: pause and resume are one control in one place. */
export function pauseControl(): { single: true } {
  return { single: true }
}
