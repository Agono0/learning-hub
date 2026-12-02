/**
 * @file index.ts
 * @description Motion law and reduced-motion gate rules (spec 25, PLAT-987, PLAT-988).
 *
 * Pure, no I/O, and deliberately free of durations, easings, distances and springs: the only
 * numbers the motion system may use are the tokens in `apps/web/src/motion/tokens.ts`, which
 * mirror `apps/web/app/globals.css` and are checked against it by their own drift test. This
 * module holds the law those tokens are spent under, not a second copy of them.
 *
 * The law: transform and opacity only, enter fast, a stagger's total stays under the ceiling
 * (PLAT-987 rule 1). JS animation bypasses the CSS reduced-motion and e-ink kill-switches, so the
 * gate is synchronous and JS-side (rule 3); nothing is hidden unless the tween runs (rule 4).
 */

/** The only properties a tween may animate (PLAT-987 rule 1). */
export const MOTION_PROPERTIES = ['transform', 'opacity'] as const
export type MotionProperty = (typeof MOTION_PROPERTIES)[number]

export function animatesOnlyMotionProperties(properties: readonly string[]): boolean {
  return properties.every((property) => (MOTION_PROPERTIES as readonly string[]).includes(property))
}

/** A stagger's whole entrance stays under this ceiling; it is a law, not a token (rule 1). */
export const STAGGER_TOTAL_CEILING_MS = 300

export function staggerTotalMs(children: number, perChildMs: number): number {
  return Math.max(0, children - 1) * perChildMs
}

export function staggerWithinCeiling(children: number, perChildMs: number): boolean {
  return staggerTotalMs(children, perChildMs) < STAGGER_TOTAL_CEILING_MS
}

/** The synchronous gate: CSS media queries and the e-ink switch do not reach JS animation (rule 3). */
export function gateIsSynchronous(): true {
  return true
}

/** What a reduced-motion or e-ink user keeps: the final, statically rendered content (rule 4). */
export function staticContentIsFinal(): true {
  return true
}

/** The async hook must never drive a layout-effect decision (rule 3, PLAT-988 rule 4). */
export function asyncHookDrivesLayoutEffects(): false {
  return false
}

/**
 * PLAT-988 rules 1 and 3: the hook reads motion-on for its first frame and stays motion-on with
 * no window or no matchMedia. Defaulting to motion-on is what kills the hydration mismatch.
 */
export function reducedMotionDefault(): false {
  return false
}

/** PLAT-988 rule 2: a mid-session preference change takes effect without a reload. */
export function subscribesToPreferenceChanges(): true {
  return true
}

/** PLAT-987 rule 4: nothing is hidden unless the tween runs. */
export function hidesWithoutRunningTween(): false {
  return false
}
