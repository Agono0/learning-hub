import { describe, expect, it } from 'vitest'
import {
  BACKGROUND_PRESETS,
  PRESET_IDS,
  PRESET_RENDER,
  presetName,
  presetParams,
  presetSeed,
  presetsForTier,
} from '../src/ambient/presets'

describe('generated background presets (AMB-951)', () => {
  it('ships five presets with bounded parameters and no shader code', () => {
    expect(PRESET_IDS).toEqual([
      'drifting-gradient',
      'aurora',
      'star-field',
      'soft-grid',
      'paper-grain',
    ])
    for (const preset of BACKGROUND_PRESETS) {
      expect(preset.params.map((p) => p.key)).toEqual(['speed', 'intensity', 'hueShift'])
      expect(preset.hasStaticFrame).toBe(true)
      expect(preset.requiresScrim).toBe(true)
    }
  })

  it('caps the animated layer at 30 fps and 1x pixel ratio', () => {
    expect(PRESET_RENDER).toEqual({ maxFps: 30, maxPixelRatio: 1 })
  })

  it('clamps the three parameters and ignores anything else', () => {
    expect(presetParams('aurora', { speed: 5, intensity: -3, hueShift: 400 })).toEqual({
      speed: 1,
      intensity: 0,
      hueShift: 180,
    })
    const defaults = presetParams('soft-grid', {})
    expect(defaults.speed).toBeCloseTo(0.35, 5)
    expect(Object.keys(defaults)).toEqual(['speed', 'intensity', 'hueShift'])
  })

  it('disables the heavy presets on a low tier device', () => {
    expect(presetsForTier('low')).toEqual(['soft-grid', 'paper-grain'])
    expect(presetsForTier('mid')).toContain('drifting-gradient')
    expect(presetsForTier('mid')).not.toContain('aurora')
    expect(presetsForTier('high')).toHaveLength(5)
  })

  it('is deterministic for a given seed and different across presets', () => {
    expect(presetSeed('aurora', 42)).toBe(presetSeed('aurora', 42))
    expect(presetSeed('aurora', 42)).not.toBe(presetSeed('star-field', 42))
    expect(presetSeed('aurora', 42)).not.toBe(presetSeed('aurora', 43))
  })

  it('takes its names from the reviewed content names, falling back to English', () => {
    const name = presetName('aurora', 'ar-EG')
    expect(typeof name.name).toBe('string')
    expect(name.translated).toBe(false)
  })
})
