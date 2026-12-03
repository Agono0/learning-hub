/**
 * Sudden change protection (spec 08 file 24, AMB-2401). Every gain change is
 * ramped, nothing longer than a second, and an interrupted ramp restarts from
 * where it actually is.
 */

/** Rule 1: the three ramp lengths, and rule 6's ceiling on any ramp. */
export const RAMP_SLIDER_MS = 50
export const RAMP_SCENE_MS = 400
export const RAMP_START_STOP_MS = 1000

export type RampKind = 'slider' | 'scene' | 'start' | 'stop'

export function rampMs(kind: RampKind): number {
  switch (kind) {
    case 'slider':
      return RAMP_SLIDER_MS
    case 'scene':
      return RAMP_SCENE_MS
    case 'start':
    case 'stop':
      return RAMP_START_STOP_MS
  }
}

/** Rule 2: playback fades in from silence, whatever the saved gain. */
export function fadeInStart(savedGain: number): { from: number; to: number; ms: number } {
  return { from: 0, to: savedGain, ms: RAMP_START_STOP_MS }
}

/** Rule 3: a pack change crossfades with no overlap longer than 200 ms. */
export function crossfade(): { overlapMs: number; bothDirections: true } {
  return { overlapMs: 200, bothDirections: true }
}

/** Rule 5: the ramp lives in the graph, so the slider shows the target, not the gain. */
export function sliderShows(): 'target' {
  return 'target'
}

/** Rule 6: a mute is obeyed inside one second. */
export function muteMs(): number {
  return Math.min(RAMP_SLIDER_MS, RAMP_START_STOP_MS)
}

/** Rule 7: an interrupted ramp restarts from the current gain. */
export function interrupt(currentGain: number, newTarget: number): { from: number; to: number } {
  return { from: currentGain, to: newTarget }
}

/** Rule 4: a chime ducks the soundscape instead of adding on top. */
export function chime(): 'duck' {
  return 'duck'
}
