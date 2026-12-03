/**
 * The motion system's public surface. App code imports from `@/motion` and nowhere else —
 * no component imports `framer-motion` or `gsap` directly (the existing `src/lib/motion.tsx`,
 * `src/lib/gsap.ts` and `src/ui` kit files are the pre-existing exceptions, migrated in
 * batches; `check:motion` lists any new bypass).
 *
 * Story surfaces are deliberately NOT re-exported here: `./story` statically imports GSAP and
 * Lenis and must stay behind a dynamic import, so importing it from this barrel would drag it
 * into every chunk. Load it with
 * `next/dynamic(() => import('@/motion/story'), { ssr: false })`.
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
export type { MotionArchetype, MotionPurpose, MotionSurfaceId, MotionSurfaceSpec } from './surfaces'

export {
  MotionSurface,
  MotionItem,
  useSurfaceMotion,
  pressTransition,
  pressScale,
} from './MotionSurface'
export type { MotionSurfaceProps, MotionItemProps } from './MotionSurface'

export { MagneticPress } from './primitives'
export type { MagneticPressProps } from './primitives'

/**
 * Re-exported so the `framer-motion` -> `motion` migration (blueprint §8, batch 7) is a
 * one-file change here plus a codemod of the existing direct imports.
 */
export {
  motion,
  AnimatePresence,
  MotionConfig,
  useReducedMotion,
  useAnimationControls,
  useInView,
  useSpring,
  useMotionValueEvent,
} from 'framer-motion'
export type { TargetAndTransition, Transition, Variants } from 'framer-motion'
