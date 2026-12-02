import { describe, expect, it } from 'vitest'
import {
  MOTION_PROPERTIES,
  STAGGER_TOTAL_CEILING_MS,
  animatesOnlyMotionProperties,
  asyncHookDrivesLayoutEffects,
  gateIsSynchronous,
  hidesWithoutRunningTween,
  reducedMotionDefault,
  staggerTotalMs,
  staggerWithinCeiling,
  staticContentIsFinal,
  subscribesToPreferenceChanges,
} from '../src/platform-motion-law'

describe('motion law (PLAT-987)', () => {
  it('animates transform and opacity only (rule 1, acceptance 1)', () => {
    expect(MOTION_PROPERTIES).toEqual(['transform', 'opacity'])
    expect(animatesOnlyMotionProperties(['opacity', 'transform'])).toBe(true)
    expect(animatesOnlyMotionProperties(['opacity', 'height'])).toBe(false)
    expect(animatesOnlyMotionProperties(['width'])).toBe(false)
  })

  it('keeps a stagger total under 300 ms (rule 1, acceptance 2)', () => {
    expect(STAGGER_TOTAL_CEILING_MS).toBe(300)
    expect(staggerTotalMs(1, 40)).toBe(0)
    expect(staggerTotalMs(5, 40)).toBe(160)
    expect(staggerWithinCeiling(5, 40)).toBe(true)
    expect(staggerWithinCeiling(20, 40)).toBe(false)
    expect(staggerWithinCeiling(9, 37)).toBe(true)
    expect(staggerWithinCeiling(10, 37)).toBe(false)
  })

  it('gates synchronously and keeps static content final (rules 3-4, acceptance 3)', () => {
    expect(gateIsSynchronous()).toBe(true)
    expect(staticContentIsFinal()).toBe(true)
    expect(asyncHookDrivesLayoutEffects()).toBe(false)
    expect(hidesWithoutRunningTween()).toBe(false)
  })
})

describe('reduced-motion hook (PLAT-988)', () => {
  it('reads motion-on by default and follows preference changes (rules 1-3)', () => {
    expect(reducedMotionDefault()).toBe(false)
    expect(subscribesToPreferenceChanges()).toBe(true)
  })

  it('never drives a layout effect where the sync gate is required (rule 4, acceptance 3)', () => {
    expect(asyncHookDrivesLayoutEffects()).toBe(false)
  })
})
