/**
 * Audio interruptions during a session (AMB-2000).
 *
 * A call, an assistant or another app taking audio focus stops the soundscape
 * for a while. What happens next depends on why: a notification blip resumes
 * on its own, a navigation prompt ducks and comes back, a call does not resume
 * until the user is back. A user who pressed pause during any of them wins,
 * because the app must never start sound the user stopped.
 *
 * Nothing here reads a platform event directly. The caller passes what the
 * platform reported, including nothing, and gets a decision back (rule 7: a
 * missing event must not break anything).
 */

export const INTERRUPTION_CLASSES = ['transient', 'ducking', 'permanent', 'none'] as const
export type InterruptionClass = (typeof INTERRUPTION_CLASSES)[number]

/** Under this, an interruption is a blip and resumes by itself (rule 1). */
export const TRANSIENT_MAX_MS = 30_000
/** Two events inside this window are one interruption, so audio does not stutter (rule 5). */
export const INTERRUPTION_DEBOUNCE_MS = 2_000
/** Ducking lowers gain by this much and restores it (rule 2). */
export const DUCK_DB = -12
/** A resume fades in over this long at the previous gain (rule 6). */
export const RESUME_FADE_MS = 400

export interface InterruptionEvent {
  kind: 'transient' | 'duck' | 'permanent' | 'ended'
  atMs: number
  /** Duration the platform reported, when it did. */
  durationMs?: number
}

export interface InterruptionState {
  active: InterruptionClass
  /** Gain the soundscape had before the interruption, restored on resume. */
  gainBefore: number
  /** True when the user pressed pause while an interruption was active (rule 3). */
  userPaused: boolean
  lastEventAtMs: number | null
  /** Cause recorded for the session record, with no detail about the other app (rule 4). */
  cause: 'call' | 'other_app' | 'notification' | 'assistant' | null
}

export const IDLE_INTERRUPTION_STATE: InterruptionState = {
  active: 'none',
  gainBefore: 1,
  userPaused: false,
  lastEventAtMs: null,
  cause: null,
}

export interface InterruptionDecision {
  state: InterruptionState
  /** What the engine should do now. */
  action: 'keep_playing' | 'pause' | 'duck' | 'restore' | 'resume' | 'stay_paused'
  duckDb: number
  fadeMs: number
}

const CAUSE_FOR: Record<string, InterruptionState['cause']> = {
  call: 'call',
  media: 'other_app',
  notification: 'notification',
  assistant: 'assistant',
}

/**
 * Applies one platform event. A repeated event inside the debounce window is
 * absorbed (rule 5), and an event the caller cannot classify is treated as
 * absent rather than as fatal (rule 7).
 */
export function applyInterruption(
  state: InterruptionState,
  event: InterruptionEvent | null,
  opts: { cause?: string } = {},
): InterruptionDecision {
  if (!event) return { state, action: 'keep_playing', duckDb: 0, fadeMs: 0 }
  if (state.lastEventAtMs !== null && event.atMs - state.lastEventAtMs < INTERRUPTION_DEBOUNCE_MS) {
    return { state, action: 'keep_playing', duckDb: 0, fadeMs: 0 }
  }
  const base = { ...state, lastEventAtMs: event.atMs }
  if (event.kind === 'duck') {
    return {
      state: { ...base, active: 'ducking', cause: CAUSE_FOR[opts.cause ?? ''] ?? state.cause },
      action: 'duck',
      duckDb: DUCK_DB,
      fadeMs: 0,
    }
  }
  if (event.kind === 'permanent') {
    return {
      state: { ...base, active: 'permanent', cause: CAUSE_FOR[opts.cause ?? ''] ?? 'other_app' },
      action: 'pause',
      duckDb: 0,
      fadeMs: 0,
    }
  }
  if (event.kind === 'transient') {
    const short = (event.durationMs ?? 0) < TRANSIENT_MAX_MS
    return {
      state: { ...base, active: short ? 'transient' : 'permanent', cause: state.cause },
      action: 'pause',
      duckDb: 0,
      fadeMs: 0,
    }
  }
  // An end event: what happens now depends on the class that was active.
  if (state.active === 'permanent') {
    return { state: { ...base, active: 'none' }, action: 'stay_paused', duckDb: 0, fadeMs: 0 }
  }
  if (state.userPaused) {
    return { state: { ...base, active: 'none' }, action: 'stay_paused', duckDb: 0, fadeMs: 0 }
  }
  if (state.active === 'ducking') {
    return {
      state: { ...base, active: 'none' },
      action: 'restore',
      duckDb: 0,
      fadeMs: RESUME_FADE_MS,
    }
  }
  return { state: { ...base, active: 'none' }, action: 'resume', duckDb: 0, fadeMs: RESUME_FADE_MS }
}

/** A pause the user asked for during an interruption outranks any resume (rule 3). */
export function userPausedDuringInterruption(state: InterruptionState): InterruptionState {
  return { ...state, userPaused: true }
}

/** The gain a resume restores: the one from before, never a louder default (rule 6). */
export function resumeGain(state: InterruptionState): number {
  return state.gainBefore
}

/** The words the bar shows, as a key the catalog owns rather than English. */
export function pauseReasonKey(state: InterruptionState): string | null {
  if (state.active === 'none') return null
  if (state.cause === 'call') return 'focus.audio.paused.call'
  if (state.cause === 'notification') return 'focus.audio.paused.notification'
  if (state.cause === 'assistant') return 'focus.audio.paused.assistant'
  return 'focus.audio.paused.otherApp'
}
