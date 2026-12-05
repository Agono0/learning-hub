/**
 * @file apps/web/tests/haptic-patterns.test.ts
 * @description The haptic map and the intensity preference that shapes it (spec 16.24 HFB-001).
 *
 * The point of these cases is that the default changes nothing: a reader who never opens the
 * setting feels exactly what the app felt before, and only a deliberate light or heavy choice moves
 * a pattern. The map itself is data, so the tests read it rather than restating the code.
 */

import { describe, expect, it } from 'vitest'
import {
  DEFAULT_HAPTIC_INTENSITY,
  HAPTIC_EVENTS,
  HAPTIC_INTENSITIES,
  hapticPatternFor,
  hapticPreview,
  isHapticEvent,
  resolveHapticIntensity,
} from '../src/platform/haptic-patterns'

describe('the map names the five events the spec asks for (HFB-001.1)', () => {
  it('covers success, warning, error, selection and drag snap', () => {
    expect([...HAPTIC_EVENTS].sort()).toEqual([
      'drag-snap',
      'error',
      'selection',
      'success',
      'warning',
    ])
  })

  it('rejects a string that is not an event', () => {
    expect(isHapticEvent('success')).toBe(true)
    expect(isHapticEvent('navigation')).toBe(false)
    expect(isHapticEvent(42)).toBe(false)
    expect(isHapticEvent(undefined)).toBe(false)
  })
})

describe('a stored intensity is read honestly (HFB-001.4)', () => {
  it('takes the three values it knows', () => {
    for (const intensity of HAPTIC_INTENSITIES) {
      expect(resolveHapticIntensity(intensity)).toBe(intensity)
    }
  })

  it('falls back to medium for anything else, so a bad value cannot mute or overdrive the app', () => {
    expect(resolveHapticIntensity(undefined)).toBe('medium')
    expect(resolveHapticIntensity(null)).toBe('medium')
    expect(resolveHapticIntensity('strong')).toBe('medium')
    expect(resolveHapticIntensity(3)).toBe('medium')
    expect(resolveHapticIntensity({ level: 'heavy' })).toBe('medium')
    expect(DEFAULT_HAPTIC_INTENSITY).toBe('medium')
  })
})

describe('at the default intensity nothing changes from the shipped feel', () => {
  it('plays the documented pattern for each event', () => {
    expect(hapticPatternFor('success', 'medium')).toEqual({ kind: 'impact', style: 'medium' })
    expect(hapticPatternFor('warning', 'medium')).toEqual({
      kind: 'vibrate',
      pattern: [40, 60, 40],
    })
    expect(hapticPatternFor('error', 'medium')).toEqual({ kind: 'vibrate', pattern: [20, 40, 20] })
    expect(hapticPatternFor('selection', 'medium')).toEqual({ kind: 'impact', style: 'light' })
    expect(hapticPatternFor('drag-snap', 'medium')).toEqual({ kind: 'impact', style: 'light' })
  })

  it('defaults to medium when no intensity is passed', () => {
    expect(hapticPatternFor('success')).toEqual(hapticPatternFor('success', 'medium'))
  })
})

describe('a lighter or heavier choice steps the map, it does not replace it', () => {
  it('steps an impact down and up by one style', () => {
    expect(hapticPatternFor('success', 'light')).toEqual({ kind: 'impact', style: 'light' })
    expect(hapticPatternFor('success', 'heavy')).toEqual({ kind: 'impact', style: 'heavy' })
  })

  it('clamps at the lightest style instead of inventing a softer one', () => {
    expect(hapticPatternFor('selection', 'light')).toEqual({ kind: 'impact', style: 'light' })
    expect(hapticPatternFor('drag-snap', 'light')).toEqual({ kind: 'impact', style: 'light' })
  })

  it('keeps a light event light at medium and lifts it to medium when heavier', () => {
    expect(hapticPatternFor('selection', 'heavy')).toEqual({ kind: 'impact', style: 'medium' })
  })

  it('shortens and lengthens a vibration pattern', () => {
    expect(hapticPatternFor('warning', 'light')).toEqual({
      kind: 'vibrate',
      pattern: [24, 36, 24],
    })
    expect(hapticPatternFor('warning', 'heavy')).toEqual({
      kind: 'vibrate',
      pattern: [60, 90, 60],
    })
    expect(hapticPatternFor('error', 'light')).toEqual({ kind: 'vibrate', pattern: [12, 24, 12] })
  })

  it('never scales a duration to zero, which some platforms read as "no haptic"', () => {
    const rows = hapticPreview().filter((row) => row.pattern.kind === 'vibrate')
    expect(rows.length).toBeGreaterThan(0)
    for (const row of rows) {
      const pattern = row.pattern as { kind: 'vibrate'; pattern: number[] }
      for (const ms of pattern.pattern) expect(ms).toBeGreaterThanOrEqual(1)
    }
  })

  it('hands back a fresh pattern, so a caller cannot mutate the map', () => {
    const first = hapticPatternFor('warning', 'medium')
    if (first.kind !== 'vibrate') throw new Error('warning should be a vibration')
    first.pattern[0] = 999
    expect(hapticPatternFor('warning', 'medium')).toEqual({
      kind: 'vibrate',
      pattern: [40, 60, 40],
    })
  })
})

describe('a settings preview can read every combination without firing one', () => {
  it('returns one row per event and intensity', () => {
    const rows = hapticPreview()
    expect(rows).toHaveLength(HAPTIC_EVENTS.length * HAPTIC_INTENSITIES.length)
    expect(rows.every((row) => isHapticEvent(row.event))).toBe(true)
  })
})
