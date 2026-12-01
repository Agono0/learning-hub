/**
 * Transitions between scenes (spec 08 file 28, AMB-2802). One rule for a
 * scene change: a 600 ms crossfade, never a slide, zoom, flash or strobe.
 */

/** Rule 1: the default crossfade, not user adjustable. */
export const CROSSFADE_MS = 600

/** Rule 3: a brightness gap this wide passes through a neutral frame. */
export const BRIGHTNESS_JUMP = 0.4

export type TransitionKind = 'crossfade' | 'slide' | 'zoom' | 'flash' | 'strobe'

/** Rule 2: crossfade is the only transition the app uses. */
export function transitionKindAllowed(kind: TransitionKind): boolean {
  return kind === 'crossfade'
}

/** Rule 3: a jump between very different brightness levels needs a neutral frame. */
export function needsNeutralFrame(before: number, after: number): boolean {
  return Math.abs(after - before) >= BRIGHTNESS_JUMP
}

export interface TransitionPlan {
  kind: 'crossfade' | 'instant' | 'defer'
  durationMs: number
}

/**
 * Rule 6 and rule 7: reduced motion makes the change instant, a low battery
 * device defers it to the next idle moment, otherwise it crossfades.
 */
export function transitionPlan(device: {
  reducedMotion: boolean
  lowBattery: boolean
}): TransitionPlan {
  if (device.reducedMotion) return { kind: 'instant', durationMs: 0 }
  if (device.lowBattery) return { kind: 'defer', durationMs: 0 }
  return { kind: 'crossfade', durationMs: CROSSFADE_MS }
}

/** Rule 4: a second change during a transition starts from the blended state. */
export function interruptTransition(blended: number): { from: number; durationMs: number } {
  const from = Math.min(Math.max(blended, 0), 1)
  return { from, durationMs: CROSSFADE_MS }
}

/** Rule 5: a transition never blocks input. */
export const TRANSITION_BLOCKS_INPUT = false
