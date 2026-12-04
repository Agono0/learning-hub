/**
 * Generated background presets (spec 08.09, AMB-951): the registry, its bounds and the tier rule.
 */
import { describe, expect, it } from 'vitest'
import { backgroundSchema } from '../src/ambient/scene'
import {
  GENERATED_PRESETS,
  animatedLayerBudget,
  presetAllowedOnTier,
  presetById,
  resolvePresetParams,
} from '../src/ambient/generated-presets'

describe('the registry', () => {
  it('lists the five presets the spec names', () => {
    expect(GENERATED_PRESETS.map((preset) => preset.id)).toEqual([
      'drifting-gradient',
      'aurora',
      'star-field',
      'soft-grid',
      'paper-grain',
    ])
  })

  it('gives every preset a name key in both languages, a cost and a static frame', () => {
    for (const preset of GENERATED_PRESETS) {
      expect(preset.nameKey.startsWith('ambient.preset.')).toBe(true)
      expect(preset.descriptionKey.endsWith('.body')).toBe(true)
      expect(['low', 'medium', 'high']).toContain(preset.cost)
      expect(preset.staticFrame).toBe(true)
      expect(preset.params.length).toBeGreaterThan(0)
    }
  })

  it('bounds every parameter and puts its default inside those bounds', () => {
    for (const preset of GENERATED_PRESETS) {
      for (const spec of preset.params) {
        expect(spec.min).toBeLessThan(spec.max)
        expect(spec.default).toBeGreaterThanOrEqual(spec.min)
        expect(spec.default).toBeLessThanOrEqual(spec.max)
      }
    }
  })

  it('says how each preset treats the theme', () => {
    const surfaces = Object.fromEntries(
      GENERATED_PRESETS.map((preset) => [preset.id, preset.surface]),
    )
    expect(surfaces['paper-grain']).toBe('theme')
    expect(surfaces['star-field']).toBe('dark')
    expect(surfaces['soft-grid']).toBe('dark')
    for (const preset of GENERATED_PRESETS) expect(['theme', 'dark']).toContain(preset.surface)
  })

  it('exposes only speed, intensity and hue shift, never anything else', () => {
    const keys = new Set(
      GENERATED_PRESETS.flatMap((preset) => preset.params.map((spec) => spec.key)),
    )
    expect([...keys].sort()).toEqual(['hueShift', 'intensity', 'speed'])
  })
})

describe('resolving parameters', () => {
  it('clamps a stored value that is out of range instead of trusting it', () => {
    const params = resolvePresetParams('aurora', { speed: 4, intensity: -2, hueShift: 999 })
    expect(params.speed).toBe(1)
    expect(params.intensity).toBe(0)
    expect(params.hueShift).toBe(180)
  })

  it('fills a missing or unusable value from the default', () => {
    const params = resolvePresetParams('drifting-gradient', { speed: Number.NaN })
    expect(params.speed).toBe(0.4)
    expect(params.intensity).toBe(0.6)
    expect(params.hueShift).toBe(0)
  })

  it('resolves the same parameters twice the same way, which is what determinism rests on', () => {
    expect(resolvePresetParams('star-field', { intensity: 0.3 })).toEqual(
      resolvePresetParams('star-field', { intensity: 0.3 }),
    )
  })
})

describe('cost and tier', () => {
  it('turns the heavy preset off on a low tier and keeps the light ones', () => {
    expect(presetAllowedOnTier('paper-grain', 'low')).toBe(false)
    expect(presetAllowedOnTier('paper-grain', 'medium')).toBe(true)
    expect(presetAllowedOnTier('drifting-gradient', 'low')).toBe(true)
  })

  it('caps the animated layer at 30 fps and 1x pixel ratio', () => {
    expect(animatedLayerBudget()).toEqual({ fps: 30, pixelRatio: 1 })
  })

  it('knows nothing about a preset that is not in the registry', () => {
    expect(presetById('nebula')).toBeNull()
    expect(presetAllowedOnTier('nebula' as never, 'high')).toBe(false)
  })
})

describe('the scene document', () => {
  it('accepts the two new presets with bounded parameters', () => {
    const parsed = backgroundSchema.parse({
      kind: 'generated',
      preset: 'paper-grain',
      seed: 7,
      params: { intensity: 0.5, hueShift: -20 },
    })
    expect(parsed).toMatchObject({ preset: 'paper-grain', seed: 7 })
  })

  it('refuses a parameter outside its bounds', () => {
    const bad = backgroundSchema.safeParse({
      kind: 'generated',
      preset: 'aurora',
      seed: 1,
      params: { speed: 1.4 },
    })
    expect(bad.success).toBe(false)
  })

  it('still accepts a generated background saved before parameters existed', () => {
    const parsed = backgroundSchema.parse({ kind: 'generated', preset: 'star-field', seed: 3 })
    expect(parsed).toMatchObject({ preset: 'star-field' })
  })
})
