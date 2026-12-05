import { describe, expect, it } from 'vitest'
import {
  DEFAULT_NIGHT_SCHEDULE,
  DIM_LIMITS,
  DIM_TOUCHES_SYSTEM_BRIGHTNESS,
  contrastRatio,
  dimColor,
  dimSurfaces,
  inNightWindow,
  lightnessLStar,
  targetDimLevel,
} from '../src/ambient/dimming'

describe('ambient dimming (AMB-1105)', () => {
  it('never touches the device brightness', () => {
    expect(DIM_TOUCHES_SYSTEM_BRIGHTNESS).toBe(false)
  })

  it('dims along perceptual lightness, not RGB channels', () => {
    const white = [255, 255, 255] as const
    const dimmed = dimColor(white, 0.5)
    expect(lightnessLStar(white)).toBeCloseTo(100, 1)
    expect(lightnessLStar(dimmed)).toBeCloseTo(50, 0)
    expect(dimColor(white, 0)).toEqual([255, 255, 255])
  })

  it('holds the 3:1 contrast floor by keeping the clock back', () => {
    const clock = [200, 200, 200] as const
    const surface = [40, 40, 40] as const
    expect(contrastRatio(clock, surface)).toBeGreaterThan(DIM_LIMITS.contrastFloor)
    const out = dimSurfaces({ clock, surface, level: 0.6, keepAwake: false })
    expect(out.floored).toBe(true)
    expect(out.clock).toEqual(clock)
    expect(contrastRatio(out.clock, out.surface)).toBeGreaterThanOrEqual(DIM_LIMITS.contrastFloor)
  })

  it('dims both together when the floor still holds', () => {
    const out = dimSurfaces({
      clock: [255, 255, 255],
      surface: [20, 20, 20],
      level: 0.4,
      keepAwake: false,
    })
    expect(out.floored).toBe(false)
    expect(out.level).toBe(0.4)
    expect(contrastRatio(out.clock, out.surface)).toBeGreaterThanOrEqual(DIM_LIMITS.contrastFloor)
  })

  it('caps the level and stands down during a keep-awake session', () => {
    const capped = dimSurfaces({
      clock: [255, 255, 255],
      surface: [20, 20, 20],
      level: 1,
      keepAwake: false,
    })
    expect(capped.level).toBe(DIM_LIMITS.maxDim)
    const awake = dimSurfaces({
      clock: [255, 255, 255],
      surface: [20, 20, 20],
      level: 0.4,
      keepAwake: true,
    })
    expect(awake).toEqual({
      clock: [255, 255, 255],
      surface: [20, 20, 20],
      level: 0,
      floored: false,
    })
  })

  it('knows the night window, including one that wraps midnight', () => {
    expect(DEFAULT_NIGHT_SCHEDULE).toEqual({ startMinutes: 22 * 60, endMinutes: 6 * 60 })
    expect(inNightWindow(23 * 60)).toBe(true)
    expect(inNightWindow(5 * 60)).toBe(true)
    expect(inNightWindow(6 * 60)).toBe(false)
    expect(inNightWindow(12 * 60)).toBe(false)
    expect(inNightWindow(22 * 60)).toBe(true)
    expect(inNightWindow(9 * 60, { startMinutes: 8 * 60, endMinutes: 10 * 60 })).toBe(true)
    expect(inNightWindow(9 * 60, { startMinutes: 9 * 60, endMinutes: 9 * 60 })).toBe(false)
  })

  it('adds one step after 90 minutes idle and stops for keep-awake', () => {
    const day = { minutesOfDay: 12 * 60, idleMs: 0, keepAwake: false }
    expect(targetDimLevel(day)).toBe(0)
    expect(targetDimLevel({ ...day, idleMs: DIM_LIMITS.idleStepAfterMs })).toBe(DIM_LIMITS.idleStep)
    expect(targetDimLevel({ minutesOfDay: 23 * 60, idleMs: 0, keepAwake: false })).toBe(
      DIM_LIMITS.maxDim,
    )
    expect(
      targetDimLevel({
        minutesOfDay: 23 * 60,
        idleMs: DIM_LIMITS.idleStepAfterMs,
        keepAwake: false,
      }),
    ).toBe(DIM_LIMITS.maxDim)
    expect(targetDimLevel({ minutesOfDay: 23 * 60, idleMs: 0, keepAwake: true })).toBe(0)
    expect(
      targetDimLevel({
        minutesOfDay: 23 * 60,
        idleMs: 0,
        keepAwake: false,
        circadianOn: true,
        circadianNight: 0.5,
      }),
    ).toBeCloseTo(0.3, 5)
  })
})
