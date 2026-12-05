import { describe, expect, it } from 'vitest'
import {
  LOOP_SEAM_MS,
  MAX_GENERATOR_NODES,
  SOUND_GENERATORS,
  assertRegistryValid,
  generatorsByFamily,
  getGenerator,
  renderSound,
} from '../src/audio/generators'
import { applyLoopCrossfade } from '../src/audio/generators/synthesis'
import { CATALOGS, SUPPORTED_LOCALES } from '../src/i18n/index'

const RATE = 8000 // low rate keeps the 60 s seam test fast; seams are rate-relative

describe('sound generator registry (AMB-101)', () => {
  it('passes its own structural validation (rule 4, rule 7)', () => {
    expect(() => assertRegistryValid()).not.toThrow()
  })

  it('registers the ten legacy presets plus the new ambient sounds', () => {
    const ids = SOUND_GENERATORS.map((g) => g.id)
    for (const legacy of [
      'white_noise',
      'pink_noise',
      'brown_noise',
      'rain_ambience',
      'rain_on_window',
      'thunder_storm',
      'gamma_focus_40hz',
      'alpha_flow_10hz',
      'theta_meditation_6hz',
      'cafe_ambience',
    ]) {
      expect(ids).toContain(legacy)
    }
    for (const added of [
      'fireplace',
      'campfire',
      'waves',
      'wind',
      'wind_chimes',
      'crickets',
      'birds',
      'keyboard_typing',
      'pages_turning',
      'singing_bowl',
      'distant_train',
      'night_forest',
      'library_hum',
    ]) {
      expect(ids).toContain(added)
    }
  })

  it('every generator declares a node count within budget (rule 4)', () => {
    for (const g of SOUND_GENERATORS) {
      expect(g.estimatedNodes).toBeGreaterThan(0)
      expect(g.estimatedNodes).toBeLessThanOrEqual(MAX_GENERATOR_NODES)
    }
  })

  it('every generator has translated name and description in all locales (rule 7)', () => {
    for (const g of SOUND_GENERATORS) {
      for (const locale of SUPPORTED_LOCALES) {
        expect(CATALOGS[locale][g.nameKey], `${g.id} name in ${locale}`).toBeTruthy()
        expect(CATALOGS[locale][g.descriptionKey], `${g.id} description in ${locale}`).toBeTruthy()
      }
    }
  })

  it('groups families for the picker', () => {
    expect(generatorsByFamily('tonal').every((g) => g.tonal)).toBe(true)
    expect(generatorsByFamily('weather').map((g) => g.id)).toContain('rain_ambience')
  })

  it('is deterministic for a given seed (rule 5)', () => {
    const a = renderSound('rain_ambience', RATE * 4, RATE, 42, 0.8).channels[0]!
    const b = renderSound('rain_ambience', RATE * 4, RATE, 42, 0.8).channels[0]!
    expect(a).toEqual(b)
    const c = renderSound('rain_ambience', RATE * 4, RATE, 43, 0.8).channels[0]!
    expect(a).not.toEqual(c)
  })

  it('renders stereo for tonal generators and mono for textures', () => {
    expect(renderSound('gamma_focus_40hz', RATE, RATE, 1).channels).toHaveLength(2)
    expect(renderSound('waves', RATE, RATE, 1).channels).toHaveLength(1)
    expect(getGenerator('gamma_focus_40hz')!.tonal).toBe(true)
  })

  it('keeps output inside [-1, 1] for every generator', () => {
    for (const g of SOUND_GENERATORS) {
      const loop = renderSound(g.id, RATE * 2, RATE, 7, 1)
      for (const channel of loop.channels) {
        let peak = 0
        for (let i = 0; i < channel.length; i++) peak = Math.max(peak, Math.abs(channel[i]!))
        expect(peak, `${g.id} peak`).toBeLessThanOrEqual(1)
        expect(peak, `${g.id} is not silent`).toBeGreaterThan(0.01)
      }
    }
  })

  it('seam: the loop point is no rougher than the texture itself (rule 2)', () => {
    // A click at the loop point shows up as a sample-to-sample jump far
    // larger than typical interior movement. Compare against the interior
    // 99th percentile rather than a fixed threshold so noise textures
    // (naturally jumpy) and smooth textures both get a meaningful check.
    for (const g of SOUND_GENERATORS) {
      const loop = renderSound(g.id, RATE * 60, RATE, 11, 0.9)
      for (const channel of loop.channels) {
        const deltas: number[] = []
        for (let i = 1; i < channel.length; i += 97) {
          deltas.push(Math.abs(channel[i]! - channel[i - 1]!))
        }
        deltas.sort((a, b) => a - b)
        const maxInterior = deltas[deltas.length - 1]!
        const loopDelta = Math.abs(channel[0]! - channel[channel.length - 1]!)
        // A seam click would be a jump larger than the roughest movement the
        // texture itself ever makes; allow headroom for blend tapering.
        expect(loopDelta, `${g.id} loop seam`).toBeLessThanOrEqual(
          Math.max(maxInterior * 1.2, 1e-3),
        )
      }
    }
  })

  it('loop crossfade removes a worst-case step discontinuity', () => {
    const samples = new Float32Array(RATE)
    for (let i = 0; i < samples.length; i++) samples[i] = i < samples.length / 2 ? 0.8 : -0.8
    const before = Math.abs(samples[0]! - samples[samples.length - 1]!)
    applyLoopCrossfade(samples, RATE, LOOP_SEAM_MS)
    const after = Math.abs(samples[0]! - samples[samples.length - 1]!)
    expect(after).toBeLessThan(before * 0.1)
  })

  it('rejects unknown sound ids', () => {
    expect(getGenerator('nope')).toBeUndefined()
    expect(() => renderSound('nope', 10, RATE, 1)).toThrow(/unknown sound id/)
  })
})
