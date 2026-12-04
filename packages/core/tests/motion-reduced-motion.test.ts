/** Reduced motion (spec 08 file 28, AMB-2801). */
import { describe, expect, it } from 'vitest'
import {
  REDUCED_MOTION_SURFACES,
  REDUCED_TRANSITION_MS,
  animationAllowed,
  reducedMotionActive,
  stillFrameIndex,
  surfaceHonoursReducedMotion,
  transitionMs,
} from '../src/motion/reduced-motion'

describe('preference', () => {
  it('applies the system setting without asking', () => {
    expect(reducedMotionActive({ system: true, app: null })).toBe(true)
    expect(reducedMotionActive({ system: false, app: null })).toBe(false)
  })

  it('lets the app setting be stricter, never looser', () => {
    expect(reducedMotionActive({ system: false, app: true })).toBe(true)
    expect(reducedMotionActive({ system: true, app: false })).toBe(true)
  })
})

describe('still frame', () => {
  it('uses the frame the scene author chose', () => {
    expect(stillFrameIndex(8, 5)).toBe(5)
  })

  it('falls back to the first frame and clamps a bad choice', () => {
    expect(stillFrameIndex(8, null)).toBe(0)
    expect(stillFrameIndex(8, 99)).toBe(7)
    expect(stillFrameIndex(8, -2)).toBe(0)
  })
})

describe('transitions and scope', () => {
  it('drops a long crossfade and keeps a short one', () => {
    expect(transitionMs(true, 600)).toBe(0)
    expect(transitionMs(false, 600)).toBe(600)
    expect(transitionMs(true, 80)).toBe(80)
    expect(REDUCED_TRANSITION_MS).toBe(100)
  })

  it('stops animation while reduced motion is on', () => {
    expect(animationAllowed(true)).toBe(false)
    expect(animationAllowed(false)).toBe(true)
  })

  it('covers the whole app, including the designer preview', () => {
    expect(REDUCED_MOTION_SURFACES).toContain('designer-preview')
    for (const surface of REDUCED_MOTION_SURFACES)
      expect(surfaceHonoursReducedMotion(surface)).toBe(true)
  })
})
