/**
 * Shape, density and elevation tests (spec MKT-103).
 */
import { describe, expect, it } from 'vitest'
import {
  DENSITY_MULTIPLIER,
  ELEVATION_STYLES,
  RADIUS_BASE,
  RADIUS_MAX,
  densityMultiplier,
  elevationTokens,
  radiusValues,
  shapeTokens,
} from '../src/design-systems'

const SCALES = Object.keys(RADIUS_BASE) as (keyof typeof RADIUS_BASE)[]

describe('radius', () => {
  it('is proportional between card and control radius', () => {
    for (const scale of SCALES) {
      const { card, control } = radiusValues(scale)
      if (card > 0) expect(card).toBeGreaterThan(control)
      expect(card).toBeLessThanOrEqual(RADIUS_MAX)
    }
  })

  it('clamps to the 0-24px band', () => {
    for (const scale of SCALES) {
      const { card, control } = radiusValues(scale)
      expect(card).toBeGreaterThanOrEqual(0)
      expect(card).toBeLessThanOrEqual(24)
      expect(control).toBeGreaterThanOrEqual(0)
      expect(control).toBeLessThanOrEqual(24)
    }
  })

  it('keeps the app default (clay) at 20px cards and 12px controls', () => {
    expect(radiusValues('clay')).toEqual({ card: 20, control: 12 })
    expect(radiusValues('sharp')).toEqual({ card: 0, control: 0 })
  })
})

describe('density', () => {
  it('maps to the three fixed multipliers', () => {
    expect(densityMultiplier('compact')).toBe(0.8)
    expect(densityMultiplier('comfortable')).toBe(1)
    expect(densityMultiplier('spacious')).toBe(1.25)
    expect(Object.keys(DENSITY_MULTIPLIER)).toHaveLength(3)
  })

  it('changes spacing and never font size', () => {
    const compact = shapeTokens(
      { radius: 'soft', density: 'compact', elevation: 'subtle' },
      'light',
    )
    const spacious = shapeTokens(
      { radius: 'soft', density: 'spacious', elevation: 'subtle' },
      'light',
    )
    expect(compact['--bento-gap']).not.toBe(spacious['--bento-gap'])
    // Shape tokens carry no font size at all: density cannot shrink text.
    expect(Object.keys(compact).some((name) => name.includes('font'))).toBe(false)
    expect(compact['--clay-radius']).toBe(spacious['--clay-radius'])
  })
})

describe('elevation', () => {
  it('offers exactly three styles', () => {
    expect(ELEVATION_STYLES).toEqual(['flat', 'subtle', 'layered'])
  })

  it('produces at most three shadow tokens per style and mode', () => {
    for (const style of ELEVATION_STYLES) {
      for (const mode of ['light', 'dark'] as const) {
        const tokens = elevationTokens(style, mode)
        expect(Object.keys(tokens)).toHaveLength(3)
      }
    }
  })

  it('never emits a value that could escape a declaration', () => {
    const unsafe = /[;{}<>`\\]|url\(|expression\(/i
    for (const style of ELEVATION_STYLES) {
      for (const mode of ['light', 'dark'] as const) {
        for (const value of Object.values(elevationTokens(style, mode))) {
          expect(unsafe.test(value), value).toBe(false)
        }
      }
    }
  })

  it('produces no shadow for the flat style', () => {
    expect(elevationTokens('flat', 'light')['--clay-shadow']).toBe('none')
  })

  it('differs between modes so depth reads correctly on light and dark', () => {
    expect(elevationTokens('layered', 'light')['--clay-shadow']).not.toBe(
      elevationTokens('layered', 'dark')['--clay-shadow'],
    )
  })
})
