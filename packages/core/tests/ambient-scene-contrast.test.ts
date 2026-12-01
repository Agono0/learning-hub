/**
 * AMB-002.3 — the scrim adapts to the background, and stops guessing when it
 * cannot measure one.
 *
 * The numbers matter: the contrast target is 4.5:1 for white text, so the tests
 * assert the ratio the formula claims, not just the shape of the result.
 */
import { describe, expect, it } from 'vitest'
import type { SceneBackground } from '../src/ambient/scene'
import {
  SCRIM_FALLBACK,
  SCRIM_MAX,
  backgroundLuminance,
  colorLuminance,
  scrimColor,
  scrimForBackground,
} from '../src/ambient/scene-contrast'

/** Contrast of white text over the scrimmed backdrop, per WCAG. */
function contrastAfterScrim(luminance: number, alpha: number): number {
  return 1.05 / (luminance * (1 - alpha) + 0.05)
}

const color = (value: string): SceneBackground => ({ kind: 'color', value })

describe('colorLuminance', () => {
  it('reads the extremes', () => {
    expect(colorLuminance('#000000')).toBe(0)
    expect(colorLuminance('#ffffff')).toBeCloseTo(1, 5)
    expect(colorLuminance('#fff')).toBeCloseTo(1, 5)
  })

  it('reads rgb() and rgba()', () => {
    expect(colorLuminance('rgb(0, 0, 0)')).toBe(0)
    expect(colorLuminance('rgba(255, 255, 255, 0.5)')).toBeCloseTo(1, 5)
  })

  it('refuses what it cannot measure instead of guessing', () => {
    expect(colorLuminance('rebeccapurple')).toBeNull()
    expect(colorLuminance('var(--scene-bg)')).toBeNull()
  })
})

describe('backgroundLuminance', () => {
  it('takes the brightest stop of a gradient', () => {
    const gradient: SceneBackground = {
      kind: 'gradient',
      angleDeg: 180,
      stops: [
        { color: '#101820', at: 0 },
        { color: '#f2f2f2', at: 1 },
      ],
    }
    expect(backgroundLuminance(gradient)).toBeCloseTo(1, 1)
  })

  it('takes the brightest blob of a mesh', () => {
    const mesh: SceneBackground = {
      kind: 'mesh',
      blobs: [
        { color: '#0a0a0a', at: 0, x: 0, y: 0, radius: 0.5 },
        { color: '#808080', at: 1, x: 1, y: 1, radius: 0.5 },
      ],
    }
    const luminance = backgroundLuminance(mesh)
    expect(luminance).toBeGreaterThan(0.1)
    expect(luminance).toBeLessThan(0.4)
  })

  it('reports nothing for a background with no colour to measure', () => {
    const image: SceneBackground = { kind: 'image', assetHash: 'a'.repeat(64), dim: 0, blur: 0 }
    expect(backgroundLuminance(image)).toBeNull()
  })
})

describe('scrimForBackground', () => {
  it('draws no scrim over a dark scene', () => {
    const scrim = scrimForBackground(color('#0b0f14'))
    expect(scrim.from).toBe(0)
    expect(scrim.measured).toBe(true)
  })

  it('reaches the contrast target over a mid grey', () => {
    const scrim = scrimForBackground(color('#808080'))
    const luminance = colorLuminance('#808080')!
    expect(contrastAfterScrim(luminance, scrim.from)).toBeGreaterThanOrEqual(4.4)
    expect(scrim.from).toBeGreaterThan(0)
    expect(scrim.from).toBeLessThan(SCRIM_MAX)
  })

  it('caps at the darkest scrim instead of going fully black', () => {
    const scrim = scrimForBackground(color('#ffffff'))
    expect(scrim.from).toBe(SCRIM_MAX)
    expect(scrim.to).toBe(0)
  })

  it('falls back to the fixed strength for an unmeasurable background', () => {
    const image: SceneBackground = { kind: 'image', assetHash: 'b'.repeat(64), dim: 0.2, blur: 4 }
    const scrim = scrimForBackground(image)
    expect(scrim).toEqual({ from: SCRIM_FALLBACK, to: 0, measured: false })
  })
})

describe('scrimColor', () => {
  it('formats an rgba stop and clamps out-of-range alpha', () => {
    expect(scrimColor(0.5)).toBe('rgba(0, 0, 0, 0.50)')
    expect(scrimColor(2)).toBe('rgba(0, 0, 0, 1.00)')
    expect(scrimColor(-1)).toBe('rgba(0, 0, 0, 0.00)')
  })
})
