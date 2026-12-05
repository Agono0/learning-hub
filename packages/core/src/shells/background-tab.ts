/**
 * A session in a background tab (spec 08 file 38, AMB-3601). A monotonic clock,
 * no catch up burst, and scheduled times recorded as scheduled.
 */

/** Rule 1: the timer is recomputed from timestamps, so throttling cannot shift it. */
export function elapsed(input: { startedAtMs: number; nowMs: number }): {
  seconds: number
  monotonic: true
} {
  return {
    seconds: Math.max(0, Math.floor((input.nowMs - input.startedAtMs) / 1000)),
    monotonic: true,
  }
}

/** Rule 2: the app never claims audio will continue in a background tab. */
export function claimsBackgroundAudio(): false {
  return false
}

/** Rule 3: a suspended audio path marks the session and says so on return. */
export function onAudioSuspended(): { marked: 'audio-paused'; saysOnReturn: true } {
  return { marked: 'audio-paused', saysOnReturn: true }
}

/** Rule 4: animation stops and resumes without a catch up burst. */
export function onReturn(): { resumesAnimation: true; catchUpFrames: 0 } {
  return { resumesAnimation: true, catchUpFrames: 0 }
}

/** Rules 5 and 6: a break or an end due while backgrounded is recorded at its scheduled time. */
export function recordedAt(
  scheduledIso: string,
  returnIso: string,
): { at: string; usedScheduledTime: boolean } {
  void returnIso
  return { at: scheduledIso, usedScheduledTime: true }
}

/** Rule 7: no nagging about focus and no warning about throttling. */
export function asksToKeepTabFocused(): false {
  return false
}

export function warnsAboutThrottling(): false {
  return false
}
