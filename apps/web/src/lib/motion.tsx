'use client'

/**
 * Clay motion constants and the synchronous motion gate: the shared spring and easing
 * (`claySpring`, `clayEase`), the stagger constants and {@link staggerDelay}, and
 * {@link motionOK} / {@link motionMode}.
 *
 * The SSR-safe entrance components that used to live here (`ClayIn`, `Reveal`, `Stagger`,
 * `StaggerItem`) and the pop variants are gone: every surface renders through
 * `MotionSurface` / `MotionItem` from `@/motion` with a registered id
 * (`docs/motion-summary.md` section 2).
 *
 * Motion law: animate transform/opacity only, enter fast, stagger totals <300ms. The
 * spring is `spring.calm` (220/30/1) and the easing tuple mirrors the CSS token
 * `--ease-clay: cubic-bezier(0.16, 1, 0.3, 1)` (expo-out, no overshoot) from
 * `apps/web/app/globals.css`.
 *
 * Accessibility: JS animations bypass the CSS kill-switches (`@media
 * (prefers-reduced-motion: reduce)` and `html.theme-e-ink` set animation/transition to
 * none in globals.css), so JS animation is gated by the synchronous {@link motionOK} gate.
 * The async `useReducedMotion` hook defaults to `false` on the first frame and only
 * updates in `useEffect`, which races layout effects.
 */

import type { Transition } from 'framer-motion'
import {
  reducedMotionFallback,
  type MotionFallback,
} from '@learning-hub/core/platform-accessibility'

/**
 * Per-child stagger step in seconds (motion law: 30–50ms between children). Used by
 * {@link staggerDelay}.
 */
export const STAGGER_STEP_S = 0.04

/**
 * Hard cap on a single child's computed stagger delay, in seconds. {@link staggerDelay}
 * clamps to this so the slowest child still starts <300ms after its container begins
 * (motion law: stagger totals <300ms).
 */
export const STAGGER_MAX_DELAY_S = 0.26

/**
 * Clay spring — the default transition for clay entrances. It is the shared
 * `spring.calm` from `src/motion/tokens.ts` (220/30/1), inside the physics contract's
 * 180-240 stiffness and 26-32 damping band (`docs/motion-blueprint.md` §3). The old
 * 400/28 overshot; the thesis has no overshoot. Delays and durations are in seconds;
 * stiffness/damping are spring physics units (framer convention).
 */
export const claySpring: Transition = { type: 'spring', stiffness: 220, damping: 30, mass: 1 }

/**
 * Bezier mirror of the CSS `--ease-clay` token as a framer easing tuple
 * (`[x1, y1, x2, y2]`, unitless coordinates): expo-out, `[0.16, 1, 0.3, 1]`, the same
 * curve as `ease.settle` in `src/motion/tokens.ts`. It used to be
 * `[0.34, 1.56, 0.64, 1]`, whose `y2 > 1` made every clay transition visibly overshoot
 * after the CSS token had already moved to expo-out. Use it where a `Transition.ease` is
 * required instead of a physics spring (springs ignore `ease`).
 */
export const clayEase: [number, number, number, number] = [0.16, 1, 0.3, 1]

/**
 * Stagger delay for the child at position `index`, in seconds:
 * `min(index * STAGGER_STEP_S, STAGGER_MAX_DELAY_S)`. Motion law keeps total stagger
 * under 300ms.
 */
export function staggerDelay(index: number): number {
  return Math.min(index * STAGGER_STEP_S, STAGGER_MAX_DELAY_S)
}

/**
 * Synchronous motion-permission gate: `false` on the server and in environments without
 * `matchMedia`, `false` when the user asks for reduced motion
 * (`prefers-reduced-motion: reduce`) or the e-ink theme is active
 * (`html.theme-e-ink`), otherwise `true`. Must be checked before ANY JS-driven
 * animation, because those CSS kill-switches do not apply to framer's runtime-driven
 * styles. Deliberately synchronous (not the async `useReducedMotion` hook) so it can be
 * called inside layout effects without a first-frame race.
 */
/**
 * How a JS animation should run (PLAT-490): `full` when motion is allowed, otherwise the platform
 * rule's fallback for the kind of motion asked for - `fade` for motion that carries the meaning of
 * the change, `none` for decoration. `motionOK` answers whether motion may run at all; this
 * answers what runs instead, and the answer comes from the rule rather than a second opinion here.
 *
 * Every entrance in this file is decorative, so the fallback is `none` and the visible behaviour
 * is what it was. The `fade` branch is for motion a change depends on.
 */
export function motionMode(essential: boolean): 'full' | MotionFallback | 'none' {
  return motionOK() ? 'full' : reducedMotionFallback(essential)
}

export function motionOK(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  if (document.documentElement.classList.contains('theme-e-ink')) return false
  return true
}
