/**
 * The motion system's public surface. App code imports from `@/motion` and nowhere else —
 * no component imports `framer-motion` or `gsap` directly (the existing `src/lib/motion.tsx`,
 * `src/lib/gsap.ts` and `src/ui` kit files are the pre-existing exceptions, migrated in
 * batches; `check:motion` lists any new bypass).
 *
 * Story surfaces are not part of this barrel and there is no story module: the app has no
 * hero or narrative section, `lenis` and `./story` were removed, and a future story surface
 * uses native scroll timelines (`animation-timeline: view()`) with no JS to load at all. The
 * `check:motion` guard still flags a static import of `@/motion/story` so the old shape cannot
 * come back by accident.
 */

export {
  duration,
  ease,
  cssEase,
  travel,
  scale,
  spring,
  stagger,
  staggerDelay,
  magnetic,
  ambient,
  scrub,
  motionTokens,
} from './tokens'
export type { MotionDuration, MotionEase } from './tokens'

export {
  SERVER_CAPABILITY,
  readMotionCapability,
  useMotionCapability,
  prefersStillness,
  useStillness,
  motionAllowed,
  richMotionAllowed,
} from './capability'
export type { MotionTier, MotionCapability } from './capability'

export { MOTION_SURFACES, motionSurfaceSpec } from './surfaces'
export { isRtlDocument, turnOffsets } from './direction'
export type { TurnOffsets } from './direction'
export type { MotionArchetype, MotionSurfaceId, MotionSurfaceSpec } from './surfaces'
// Type-only: erased at build, so it does not pull the notes module into the browser bundle.
export type { MotionPurpose } from './surface-notes'

export {
  MotionSurface,
  MotionItem,
  useSurfaceMotion,
  pressTransition,
  pressScale,
} from './MotionSurface'
export type { MotionSurfaceProps, MotionItemProps } from './MotionSurface'

export { useAmbientPause } from './useAmbientPause'

export { MagneticPress } from './primitives'
export type { MagneticPressProps } from './primitives'

/**
 * Re-exported so the `framer-motion` -> `motion` migration (blueprint §8, batch 7) is a
 * one-file change here plus a codemod of the existing direct imports.
 */
export {
  animate,
  motion,
  AnimatePresence,
  MotionConfig,
  useReducedMotion,
  useAnimationControls,
  useInView,
  useSpring,
  useMotionValue,
  useMotionValueEvent,
} from 'framer-motion'
export type { TargetAndTransition, Transition, Variants } from 'framer-motion'
