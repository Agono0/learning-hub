import { describe, expect, it } from 'vitest'
import { blendMood, easeOutCubic } from '../src/lib/three/mood-fade'
import { resolveWorldMood } from '../src/lib/three/WorldMood'

describe('blendMood (spec 07/MKT-39503 rule 4)', () => {
  const calm = resolveWorldMood('calm')
  const midnight = resolveWorldMood('midnight')
  it('starts at the old mood and ends at the new one', () => {
    expect(blendMood(calm, midnight, 0)).toEqual(calm)
    expect(blendMood(calm, midnight, 1)).toEqual(midnight)
  })
  it('the middle sits between the two exposures and follows the target night flag', () => {
    const mid = blendMood(calm, midnight, 0.5)
    const lo = Math.min(calm.exposure, midnight.exposure)
    const hi = Math.max(calm.exposure, midnight.exposure)
    expect(mid.exposure).toBeGreaterThanOrEqual(lo)
    expect(mid.exposure).toBeLessThanOrEqual(hi)
    expect(mid.night).toBe(midnight.night)
  })
  it('eases from 0 to 1 and clamps', () => {
    expect(easeOutCubic(-1)).toBe(0)
    expect(easeOutCubic(2)).toBe(1)
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5)
  })
})
