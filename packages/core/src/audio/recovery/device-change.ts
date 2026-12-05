/**
 * Output device changes during a session (AMB-2001).
 *
 * Headphones coming out of a jack is the classic way an ambient app blasts a
 * room. The rule is therefore: pause first, ask second, and never switch
 * silently. A device the user just connected is the one case that does not
 * need asking, because they asked by plugging it in.
 */

export const OUTPUT_KINDS = ['speakers', 'headphones', 'bluetooth', 'other'] as const
export type OutputKind = (typeof OUTPUT_KINDS)[number]

/** Resume always fades in over this long (rule 4). */
export const DEVICE_RESUME_FADE_MS = 400

export interface OutputDevice {
  id: string
  kind: OutputKind
  /** The platform's own label, shown to the user as it came. */
  label: string
}

export interface DeviceChangeState {
  active: OutputDevice | null
  /** True while the user has not answered the continue prompt. */
  awaitingAnswer: boolean
  /** Device chosen for this session only (rule 5). */
  sessionChoice: OutputDevice | null
}

export const NO_DEVICE_CHANGE: DeviceChangeState = {
  active: null,
  awaitingAnswer: false,
  sessionChoice: null,
}

export interface DeviceChangeDecision {
  state: DeviceChangeState
  action: 'pause' | 'keep_playing' | 'prompt' | 'resume' | 'stay_paused'
  /** The device named in the prompt (rule 2), when there is one. */
  namedDevice: string | null
  fadeMs: number
  /** Key the catalog owns, so the prompt is not English in core. */
  promptKey: string | null
}

const needsAsking = (next: OutputDevice, connectedThisSession: boolean): boolean => {
  if (next.kind === 'headphones') return false
  if (next.kind === 'bluetooth' && connectedThisSession) return false
  return true
}

/**
 * Applies a route change. A change away from the active output pauses at once
 * (rule 1) and asks once, naming the new device (rule 2), except for
 * headphones or a Bluetooth device connected in this session (rule 3).
 */
export function applyDeviceChange(
  state: DeviceChangeState,
  next: OutputDevice | null,
  connectedThisSession = false,
): DeviceChangeDecision {
  if (next === null) {
    return {
      state: { ...state, active: null, awaitingAnswer: false },
      action: 'pause',
      namedDevice: null,
      fadeMs: 0,
      promptKey: 'focus.audio.device.gone',
    }
  }
  if (state.active !== null && state.active.id === next.id) {
    return {
      state: { ...state, active: next },
      action: 'keep_playing',
      namedDevice: null,
      fadeMs: 0,
      promptKey: null,
    }
  }
  if (!needsAsking(next, connectedThisSession)) {
    return {
      state: { ...state, active: next, awaitingAnswer: false, sessionChoice: next },
      action: 'resume',
      namedDevice: next.label,
      fadeMs: DEVICE_RESUME_FADE_MS,
      promptKey: null,
    }
  }
  return {
    state: { ...state, active: next, awaitingAnswer: true },
    action: 'prompt',
    namedDevice: next.label,
    fadeMs: 0,
    promptKey: 'focus.audio.device.continueHere',
  }
}

/** The answer to the prompt: continue on the new device, or stay paused (rule 6). */
export function answerDevicePrompt(
  state: DeviceChangeState,
  continueOnNew: boolean,
): DeviceChangeDecision {
  if (!state.awaitingAnswer) {
    return { state, action: 'stay_paused', namedDevice: null, fadeMs: 0, promptKey: null }
  }
  if (!continueOnNew) {
    return {
      state: { ...state, active: null, awaitingAnswer: false, sessionChoice: null },
      action: 'stay_paused',
      namedDevice: null,
      fadeMs: 0,
      promptKey: null,
    }
  }
  return {
    state: { ...state, awaitingAnswer: false, sessionChoice: state.active },
    action: 'resume',
    namedDevice: state.active?.label ?? null,
    fadeMs: DEVICE_RESUME_FADE_MS,
    promptKey: null,
  }
}

/**
 * Where audio is allowed to go. A device that disappeared mid playback is
 * never silently replaced (rule 6): the caller gets null and pauses.
 */
export function deviceForPlayback(state: DeviceChangeState): OutputDevice | null {
  if (state.awaitingAnswer) return null
  return state.sessionChoice ?? state.active
}
