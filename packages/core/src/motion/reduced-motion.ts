/**
 * Reduced motion (spec 08 file 28, AMB-2801). The system preference is read
 * and applied without asking; the in-app toggle may only make it stricter.
 */

/** Rule 3: no crossfade longer than this survives reduced motion. */
export const REDUCED_TRANSITION_MS = 100

export interface MotionPreferences {
  /** The system reduced motion setting. */
  system: boolean
  /** The in-app toggle; null when the user never set it. */
  app: boolean | null
}

/**
 * Rule 1 and rule 5: the preference applies as soon as the system sets it, and
 * the app setting wins only when it is stricter, so `app: false` can never
 * switch motion back on over a system request.
 */
export function reducedMotionActive(prefs: MotionPreferences): boolean {
  if (prefs.system) return true
  return prefs.app === true
}

/** Rule 2: a still frame chosen by the scene author, never a random frame. */
export function stillFrameIndex(frames: number, authorChoice: number | null): number {
  if (frames <= 0) return 0
  if (authorChoice === null) return 0
  return Math.min(Math.max(Math.trunc(authorChoice), 0), frames - 1)
}

/** Rule 3: reduced motion makes a transition instant, otherwise it keeps its own duration. */
export function transitionMs(reduced: boolean, fullMs: number): number {
  if (!reduced) return fullMs
  return fullMs > REDUCED_TRANSITION_MS ? 0 : fullMs
}

/** Rule 7: nothing overrides the preference for a nicer effect. */
export function animationAllowed(reduced: boolean): boolean {
  return !reduced
}

/** Rule 6: the preference covers the whole app, including the designer preview. */
export const REDUCED_MOTION_SURFACES = [
  'app',
  'focus',
  'designer-preview',
  'shared-display',
] as const
export type MotionSurface = (typeof REDUCED_MOTION_SURFACES)[number]

export function surfaceHonoursReducedMotion(surface: MotionSurface): boolean {
  return REDUCED_MOTION_SURFACES.includes(surface)
}
