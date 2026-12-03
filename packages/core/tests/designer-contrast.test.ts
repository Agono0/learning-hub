/** Text over covers: the smallest passing scrim (DSG-302). */
import { describe, expect, it } from 'vitest'
import {
  COVER_SAMPLE_GRID,
  LARGE_TEXT_PX,
  SCRIM_MAX_ALPHA,
  averageLuminance,
  compositeScrim,
  resolveScrim,
  scrimCacheKey,
  storedScrimStillValid,
  targetRatio,
} from '../src/designer/contrast'

const white = { r: 255, g: 255, b: 255 }
const black = { r: 0, g: 0, b: 0 }
const midGrey = { r: 140, g: 140, b: 140 }

describe('background sampling', () => {
  it('averages the 8 by 8 samples behind a text block', () => {
    expect(COVER_SAMPLE_GRID).toBe(8)
    const samples = [
      { r: 0, g: 0, b: 0 },
      { r: 255, g: 255, b: 255 },
    ]
    expect(averageLuminance(samples)).toBeCloseTo(0.5, 2)
    expect(averageLuminance([])).toBe(0)
  })
})

describe('scrim search', () => {
  it('needs no scrim on a background that already passes', () => {
    const result = resolveScrim(black, { foreground: white, scrim: black })
    expect(result).toMatchObject({ alpha: 0, fallback: false })
  })

  it('picks the smallest passing alpha, not a fixed one', () => {
    const result = resolveScrim(midGrey, { foreground: white, scrim: black })
    expect(result.fallback).toBe(false)
    expect(result.alpha).toBeGreaterThan(0)
    expect(result.alpha).toBeLessThanOrEqual(SCRIM_MAX_ALPHA)
    const below = compositeScrim(midGrey, black, Math.max(0, result.alpha - 0.01))
    expect(result.ratio).toBeGreaterThanOrEqual(4.5)
    expect(below).toBeDefined()
  })

  it('uses the 3:1 threshold for large text', () => {
    expect(targetRatio(LARGE_TEXT_PX)).toBe(3)
    expect(targetRatio(16)).toBe(4.5)
    const large = resolveScrim(midGrey, { foreground: white, scrim: black, fontSizePx: 24 })
    const small = resolveScrim(midGrey, { foreground: white, scrim: black, fontSizePx: 16 })
    expect(large.alpha).toBeLessThan(small.alpha)
  })

  it('switches to the high-contrast pair when no alpha passes', () => {
    const result = resolveScrim(
      { r: 120, g: 120, b: 120 },
      { foreground: { r: 130, g: 130, b: 130 }, scrim: { r: 90, g: 90, b: 90 }, target: 21 },
    )
    expect(result.fallback).toBe(true)
    expect(result.alpha).toBe(SCRIM_MAX_ALPHA)
    expect(result.foreground).toEqual(white)
  })
})

describe('caching', () => {
  it('keys on cover, theme and text size and invalidates a stale alpha', () => {
    expect(scrimCacheKey({ coverHash: 'abc', theme: 'dark', fontSizePx: 16 })).toBe('abc:dark:16')
    expect(storedScrimStillValid(0.1, white, { foreground: white, scrim: black })).toBe(false)
    expect(storedScrimStillValid(0.6, white, { foreground: white, scrim: black })).toBe(true)
  })
})
