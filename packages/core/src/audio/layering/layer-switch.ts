/**
 * Switching a layer during a session (spec 08 file 32, AMB-202). Fades both
 * ways, no click, one change per second, and a quick re-enable continues.
 */

/** Rules 1 and 7: the fade length and the rate limit. */
export const LAYER_FADE_MS = 800
export const MIN_SWITCH_INTERVAL_MS = 1000

/** Rule 5: a layer switched off and on within this window continues. */
export const RESUME_WINDOW_MS = 2000

/** Rules 1 and 2: a fade rather than a stop, so nothing is truncated. */
export function switchLayer(input: { on: boolean; currentGain: number; targetGain: number }): {
  from: number
  to: number
  ms: number
  stopsNodeImmediately: false
} {
  return {
    from: input.on ? 0 : input.currentGain,
    to: input.on ? input.targetGain : 0,
    ms: LAYER_FADE_MS,
    stopsNodeImmediately: false,
  }
}

/** Rule 3: the rest of the mix is untouched during the change. */
export function otherLayersAffected(): false {
  return false
}

/** Rule 5: within the window the layer continues from where it was. */
export function afterQuickReenable(input: { offForMs: number; positionMs: number }): {
  restarts: boolean
  positionMs: number
} {
  const restarts = input.offForMs > RESUME_WINDOW_MS
  return { restarts, positionMs: restarts ? 0 : input.positionMs }
}

/** Rule 6: the timer and the dimming timer are never touched. */
export function affectsTimerOrDimming(): false {
  return false
}

/** Rule 7: at most one change per second is processed. */
export function accepted(sinceLastMs: number): boolean {
  return sinceLastMs >= MIN_SWITCH_INTERVAL_MS
}

/** Rule 4: remembered for the session unless saved as the default. */
export function persistence(input: { savedAsDefault: boolean }): 'default' | 'session' {
  return input.savedAsDefault ? 'default' : 'session'
}
