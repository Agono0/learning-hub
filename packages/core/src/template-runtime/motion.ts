/**
 * Motion presets (VTB-330). A closed list of animations a node can carry; a template cannot
 * define keyframes. Every preset resolves to its final state under reduced motion, duration is
 * clamped to 100-800 ms, and no preset flashes (opacity moves at most once, so well under three
 * flashes a second). Slide-in mirrors for RTL because it travels along the inline axis.
 */
export const MOTION_PRESETS = ['fadeIn', 'slideInStart', 'countUp'] as const
export type MotionPreset = (typeof MOTION_PRESETS)[number]

export const MOTION_MIN_MS = 100
export const MOTION_MAX_MS = 800
export const MOTION_DEFAULT_MS = 240

export interface NodeMotion {
  preset: MotionPreset
  duration: number
}

export const isMotionPreset = (value: unknown): value is MotionPreset =>
  typeof value === 'string' && (MOTION_PRESETS as readonly string[]).includes(value)

/** Clamp a duration into the allowed range; anything unusable falls back to the default. */
export function clampMotionDuration(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return MOTION_DEFAULT_MS
  return Math.min(MOTION_MAX_MS, Math.max(MOTION_MIN_MS, Math.round(value)))
}

export function readNodeMotion(value: unknown): NodeMotion | null {
  if (!value || typeof value !== 'object') return null
  const record = value as { preset?: unknown; duration?: unknown }
  if (!isMotionPreset(record.preset)) return null
  return { preset: record.preset, duration: clampMotionDuration(record.duration) }
}

/** CSS class that runs the preset, or undefined when motion is off or reduced. */
export function motionClass(motion: NodeMotion | null, reduced: boolean): string | undefined {
  if (!motion || reduced) return undefined
  return `lh-motion-${motion.preset}`
}

/** Inline style carrying the clamped duration; nothing to animate when reduced. */
export function motionStyle(
  motion: NodeMotion | null,
  reduced: boolean,
): { animationDuration?: string } {
  if (!motion || reduced) return {}
  return { animationDuration: `${clampMotionDuration(motion.duration)}ms` }
}
