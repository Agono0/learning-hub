'use client'

/**
 * Motion tokens — the only numbers the motion system may use.
 *
 * Every value mirrors a CSS token in `apps/web/app/globals.css` (`--ease-*`,
 * `--duration-*`) or a distance/spring from the physics contract in
 * `docs/motion-blueprint.md` §3. The CSS stays the source of truth for what a stylesheet
 * can express; this file is the JS mirror, and `apps/web/tests/motion-tokens.test.ts`
 * parses `globals.css` and fails if the two drift (they drifted once already: the old
 * `clayEase` still mirrored a springy curve the CSS token had moved away from).
 *
 * Nothing here reads the DOM or `window`, so it is safe to import from a server component.
 */

/** Durations in milliseconds, named by intent rather than by length. */
export const duration = {
  /**
   * Press and hover feedback: the acknowledgement that a pointer landed. This is feedback
   * latency, not a micro-interaction, and it is deliberately below the 160-260ms band the
   * brief sets for micro-interactions.
   */
  press: 120,
  /** Icon swaps, chip state, a sliding tab pill. The floor of the micro-interaction band. */
  micro: 160,
  /** Entrances, reveals, progress fills, sheet bodies. */
  base: 240,
  /** Large surfaces and world entrances only. */
  slow: 400,
  /**
   * The blur reveal: the opening block of a page, arriving as one gesture. This is the user's own
   * figure (420-520ms) for that one moment, and it sits just above `slow` on purpose — the page's
   * first paint is the one entrance that is allowed to take its time, because nothing is waiting on
   * it yet. Only a blur reveal uses it.
   */
  reveal: 480,
} as const

/**
 * Story-surface timing. These are the only durations in the system above `slow`, and they
 * exist because a section entrance on a story surface is a different thing from a product
 * surface entrance: 550-850ms of travel with a 50-75ms stagger, instead of the 240-400ms
 * operate-mode entrance that would read as lag on a tool route. Nothing in operate mode may
 * use them (`docs/motion-blueprint.md` §4.1).
 */
export const story = {
  /** Section entrance on a story surface. */
  entrance: 700,
  /** Per-child step on a story surface, in milliseconds. */
  stagger: 64,
} as const

/**
 * Easing curves as cubic-bezier tuples (`[x1, y1, x2, y2]`), the form framer-motion and
 * GSAP's `CustomEase` both accept. `settle` is the default: exponential deceleration, no
 * overshoot — the "Settle" motif from the blueprint.
 */
export const ease = {
  /** The default for everything that lands. */
  settle: [0.16, 1, 0.3, 1],
  /** Standard entrance, and the shared family for progress semantics. */
  enter: [0.22, 1, 0.36, 1],
  /** Slides, drawers, shared-layout moves. */
  move: [0.25, 1, 0.5, 1],
  /** Phone sheets (iOS-like). */
  drawer: [0.32, 0.72, 0, 1],
  /** Exits. Always faster than the entrance it pairs with. */
  exit: [0.4, 0, 1, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>

/** A CSS `cubic-bezier()` string for a token curve, for inline styles. */
export function cssEase(curve: readonly [number, number, number, number]): string {
  return `cubic-bezier(${curve.join(', ')})`
}

/** Travel distances in pixels. Short and grounded: nothing flies in from off-screen. */
export const travel = {
  /** The default entrance offset. */
  reveal: 12,
  /** Hero-scale blocks only. */
  revealMax: 24,
} as const

/** Scale endpoints. */
export const scale = {
  /** Cards and panels entering. */
  enterFrom: 0.97,
  /** Tactile press. */
  press: 0.98,
} as const

/**
 * Springs, for values that are physically dragged (a slider thumb, a reordered card) —
 * never for entrances, where a spring reads as indecision. Near-critically damped: no
 * visible overshoot.
 */
export const spring = {
  /**
   * The only spring in the system: near-critically damped, inside the brief's band
   * (stiffness 180-240, damping 26-32, mass 1). A second, faster spring was removed because
   * it sat outside the band and nothing needed it.
   */
  calm: { type: 'spring', stiffness: 220, damping: 30, mass: 1 },
} as const

/** Stagger rhythm: 40ms per child, hard cap so the last child starts < 300ms in. */
export const stagger = {
  step: 0.04,
  cap: 0.26,
} as const

/** Stagger delay for child `index`, clamped to the cap. Seconds, for framer/GSAP. */
export function staggerDelay(index: number): number {
  return Math.min(index * stagger.step, stagger.cap)
}

/** Cursor-reactive limits (fine pointers only). */
export const magnetic = {
  /** Default pull toward the cursor. */
  pull: 6,
  /** Hard ceiling. */
  pullMax: 10,
} as const

/** Ambient loops: imperceptibly slow, ultra-low contrast, paused off-screen. */
export const ambient = {
  /** Minimum cycle in seconds. */
  cycleS: 18,
} as const

/** Scroll scrubbing (story surfaces only). */
export const scrub = {
  /** GSAP `scrub` smoothing, in seconds. Never higher. */
  smooth: 1.2,
} as const

/** The whole token set, for consumers that want one import. */
export const motionTokens = {
  duration,
  story,
  ease,
  travel,
  scale,
  spring,
  stagger,
  magnetic,
  ambient,
  scrub,
} as const

export type MotionDuration = keyof typeof duration
export type MotionEase = keyof typeof ease
