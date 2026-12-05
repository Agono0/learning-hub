/** A scene that dims over the session (spec 08 file 30, AMB-3002). */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_DIM,
  DIM_FLOOR,
  RESTORE_SECONDS,
  brightnessAfterInteraction,
  dimmedBrightness,
  elapsedForCurve,
  manifestErrors,
  pinned,
  touchesSystemBrightness,
} from '../src/focus/clock/dimming'

describe('the curve', () => {
  it('is off by default', () => {
    expect(DEFAULT_DIM).toBeNull()
    expect(dimmedBrightness(1, 30, null)).toBe(1)
  })

  it('dims faster on the moderate rate and never below the floor', () => {
    expect(DIM_FLOOR).toBe(0.6)
    const gentle = dimmedBrightness(1, 25, 'gentle')
    const moderate = dimmedBrightness(1, 25, 'moderate')
    expect(moderate).toBeLessThan(gentle)
    expect(dimmedBrightness(1, 600, 'moderate')).toBe(0.6)
  })

  it('restores the start for thirty seconds after an interaction', () => {
    expect(RESTORE_SECONDS).toBe(30)
    expect(brightnessAfterInteraction(1, 5)).toBe(1)
    expect(brightnessAfterInteraction(1, 31)).toBeNull()
  })

  it('does not count break time toward the curve', () => {
    expect(elapsedForCurve(60, 10)).toBe(50)
  })
})

describe('limits', () => {
  it('can be pinned for the session', () => {
    expect(pinned(true)).toBe(true)
  })

  it('never touches the system brightness', () => {
    expect(touchesSystemBrightness()).toBe(false)
  })

  it('states the rate and floor in the manifest', () => {
    expect(manifestErrors({ dimRate: 'gentle', dimFloor: 0.7 })).toEqual([])
    expect(manifestErrors({ dimRate: 'fast' as never })).toHaveLength(1)
    expect(manifestErrors({ dimFloor: 0.3 })).toHaveLength(1)
  })
})
