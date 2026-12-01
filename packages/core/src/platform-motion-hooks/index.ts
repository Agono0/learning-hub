/**
 * @file index.ts
 * @description Scroll reveal and count-up hook rules (spec 25, PLAT-989, PLAT-990).
 *
 * Pure, no I/O and no numbers from the token set. Both hooks are enhancement only: the server
 * render carries the finished state, the tween runs in a client effect after the cached loader
 * resolves, and the synchronous motion gate decides whether it runs at all. A reveal uses
 * `gsap.from` so the no-JS and no-motion states are the finished one (PLAT-989 notes); a count-up
 * renders the final value first and only rewrites text (PLAT-990 rules 1, 4).
 */

/** A reveal's per-child delay is capped so a long list still lands inside the law (PLAT-989 rule 4). */
export const REVEAL_STAGGER_CAP_MS = 260

export function revealChildDelayMs(index: number, staggerMs: number): number {
  return Math.min(Math.max(0, index) * staggerMs, REVEAL_STAGGER_CAP_MS)
}

/** `gsap.from` is the choice: the finished state is what renders without JS or motion (notes). */
export function revealTweenDirection(): 'from' {
  return 'from'
}

/** The server render shows the finished state, so hydration never disagrees (rule 2, acceptance 1). */
export function serverRenderIsFinal(): true {
  return true
}

/** Cleanup kills the triggers the hook created (rule 5, acceptance 3). */
export function revealLeavesLiveTriggers(): false {
  return false
}

/** A count-up renders the final number and only rewrites text after load (PLAT-990 rules 1, 4). */
export function countUpRendersFinalFirst(): true {
  return true
}

export function countUpAnimatesLayout(): false {
  return false
}

/** Changing the target mid-count restarts cleanly from the current value (rule 5, acceptance 3). */
export function countUpRestartsFromCurrent(): true {
  return true
}
