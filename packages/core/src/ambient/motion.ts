/**
 * Motion limits for the ambient screen (AMB-1101).
 *
 * The screen is allowed three movements and no more: a slow fade, a breathing
 * pulse and a drifting gradient. Everything that pulls the eye — parallax,
 * particles, video, marquees, motion tied to audio volume — is refused by name.
 *
 * The policy is a pure decision so the screen component and the scene editor
 * cannot disagree: the caller passes the system reduced-motion preference, the
 * window visibility, the battery state and how many elements are already
 * animating, and gets back either the motion it may run (with its duration) or
 * the reason it may not.
 */

/** The only three movements the ambient screen may use. */
export const MOTION_KINDS = ['fade', 'pulse', 'drift'] as const

export type MotionKind = (typeof MOTION_KINDS)[number]

/** Motion the ambient screen never uses (rule 2). */
export const FORBIDDEN_MOTION = [
  'parallax',
  'particles',
  'video',
  'marquee',
  'audio-reactive',
] as const

export type ForbiddenMotion = (typeof FORBIDDEN_MOTION)[number]

/** Duration floors and ceilings, in milliseconds (rules 1 and 3). */
export const MOTION_LIMITS = {
  /** A fade takes at least this long. */
  fadeMinMs: 800,
  /** Under reduced motion a fade is this short at most. */
  reducedFadeMaxMs: 200,
  /** Breathing pulse cycle. */
  pulseMinMs: 4_000,
  pulseMaxMs: 8_000,
  /** Gradient drift cycle; slower than this per cycle. */
  driftMinMs: 30_000,
} as const

/** Only these CSS properties may animate (rule 6). */
export const MOTION_PROPERTIES = ['transform', 'opacity'] as const

export type MotionProperty = (typeof MOTION_PROPERTIES)[number]

export interface MotionRequest {
  kind: MotionKind
  /** Fade length, or the cycle length of a pulse or a drift. */
  durationMs: number
  /** The system (or the user's) reduced-motion preference. */
  reducedMotion: boolean
  /** True when the window or tab is not visible. */
  hidden: boolean
  /** True when the device reports low battery. */
  lowBattery: boolean
  /** How many elements are already animating on the screen. */
  animatedElements: number
}

export type MotionStopReason =
  'forbidden' | 'reduced-motion' | 'hidden' | 'low-battery' | 'too-fast' | 'already-animating'

export type MotionDecision =
  | {
      animate: true
      kind: MotionKind
      durationMs: number
      properties: typeof MOTION_PROPERTIES
    }
  | { animate: false; reason: MotionStopReason }

/** True for the properties the screen may animate; anything else is refused. */
export function isMotionProperty(property: string): property is MotionProperty {
  return (MOTION_PROPERTIES as readonly string[]).includes(property)
}

function isKind(kind: string): kind is MotionKind {
  return (MOTION_KINDS as readonly string[]).includes(kind)
}

/**
 * Decides whether one motion may run, and for how long.
 *
 * Order matters: a refusal the user did not ask for (hidden window, low battery,
 * a second element) wins over a timing problem, so the screen stops quietly
 * rather than reporting a fast animation.
 */
export function motionDecision(req: MotionRequest): MotionDecision {
  if (!isKind(req.kind)) return { animate: false, reason: 'forbidden' }
  if (req.hidden) return { animate: false, reason: 'hidden' }
  if (req.lowBattery) return { animate: false, reason: 'low-battery' }
  if (req.animatedElements >= 1) return { animate: false, reason: 'already-animating' }

  if (req.reducedMotion) {
    if (req.kind !== 'fade') return { animate: false, reason: 'reduced-motion' }
    return {
      animate: true,
      kind: 'fade',
      durationMs: Math.min(req.durationMs, MOTION_LIMITS.reducedFadeMaxMs),
      properties: MOTION_PROPERTIES,
    }
  }

  const { fadeMinMs, pulseMinMs, pulseMaxMs, driftMinMs } = MOTION_LIMITS
  if (req.kind === 'fade') {
    if (req.durationMs < fadeMinMs) return { animate: false, reason: 'too-fast' }
  } else if (req.kind === 'pulse') {
    if (req.durationMs < pulseMinMs || req.durationMs > pulseMaxMs) {
      return { animate: false, reason: 'too-fast' }
    }
  } else if (req.durationMs <= driftMinMs) {
    return { animate: false, reason: 'too-fast' }
  }

  return {
    animate: true,
    kind: req.kind,
    durationMs: req.durationMs,
    properties: MOTION_PROPERTIES,
  }
}

/**
 * The drift direction follows the reading start edge, so it is the only motion
 * that mirrors: right-to-left screens drift the other way (Arabic and RTL).
 */
export function driftDirection(direction: 'ltr' | 'rtl'): 1 | -1 {
  return direction === 'rtl' ? -1 : 1
}
