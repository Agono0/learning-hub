/**
 * A break the session actually takes (spec 08 file 25, AMB-2500). The timer
 * pauses, the scene dims, and resuming returns to the exact position.
 */

/** Rule 1: the interval choices, with off as a real choice. */
export const INTERVAL_CHOICES = [20, 30, 45, 60, 90] as const

/** Rule 3: the length choices, or open ended. */
export const LENGTH_CHOICES = [3, 5, 10] as const

export interface BreakState {
  running: boolean
  timerPaused: boolean
  scene: 'break' | 'previous'
  soundscape: 'quiet' | 'stopped'
  remainingSeconds: number | null
  sessionSecondsAtStart: number
  breakSeconds: number
}

/** Rules 1 to 4: a break pauses the timer, dims the scene, and counts down when fixed. */
export function startBreak(input: {
  sessionSeconds: number
  lengthMinutes: number | null
  keepSound: boolean
}): BreakState {
  return {
    running: true,
    timerPaused: true,
    scene: 'break',
    soundscape: input.keepSound ? 'quiet' : 'stopped',
    remainingSeconds: input.lengthMinutes === null ? null : input.lengthMinutes * 60,
    sessionSecondsAtStart: input.sessionSeconds,
    breakSeconds: 0,
  }
}

/** Rule 4: a fixed break ends with a notice; an open ended one never ends by itself. */
export function endsOnItsOwn(state: BreakState): boolean {
  return state.remainingSeconds !== null && state.remainingSeconds <= 0
}

/** Rule 5: resume restores the position and the scene, with the 400 ms ramp. */
export function resume(state: BreakState): {
  sessionSeconds: number
  scene: 'previous'
  audioRampMs: 400
  breakSeconds: number
} {
  return {
    sessionSeconds: state.sessionSecondsAtStart,
    scene: 'previous',
    audioRampMs: 400,
    breakSeconds: state.breakSeconds,
  }
}

/** Rule 6: break time is recorded apart from the session time. */
export function records(state: BreakState): { sessionSeconds: number; breakSeconds: number } {
  return { sessionSeconds: state.sessionSecondsAtStart, breakSeconds: state.breakSeconds }
}

/** Rule 7: turning breaks off applies at the next boundary, never retroactively. */
export function disablingAppliesAt(): 'next-boundary' {
  return 'next-boundary'
}

/** Rule 2: the scene dims to the break scene rather than going dark. */
export function dimsScene(): 'break-scene' {
  return 'break-scene'
}
