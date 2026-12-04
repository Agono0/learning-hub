/**
 * Volume limits and hearing comfort (spec 08 file 24, AMB-2400 to 2406).
 * Includes the offline render check of AMB-2405: no audio hardware needed.
 */
import { describe, expect, it } from 'vitest'
import {
  BUILTIN_PRESETS,
  LOUD_MARKER_VOLUME,
  MEASURE_LIMITS,
  MIXER_LIMITS,
  OUTPUT_CEILING,
  RAMP_MS,
  SPEAKER_OFFSET_DB,
  VOLUME_COPY_BANNED,
  VOLUME_COPY_KEYS,
  classifyOutputLabel,
  clampToCeiling,
  createMixerState,
  defaultOutputProfiles,
  effectiveMasterGain,
  gainAt,
  headroomScale,
  levelChangeDb,
  loudMarker,
  measureLevel,
  mixDown,
  parseOutputProfiles,
  planRamp,
  rememberOutputVolume,
  renderSound,
  soundIds,
  softLimit,
  speakerVolume,
  volumeForOutput,
  volumeToGain,
  type MixerState,
} from '../src/audio/index'
import { en } from '../src/i18n/catalogs/en'
import { ar } from '../src/i18n/catalogs/ar'
import { VOLUME_BASELINES } from './volume-baselines'

describe('ceiling and soft limiter (AMB-2400)', () => {
  it('caps the master gain at 0.7 and only lets it go lower', () => {
    expect(clampToCeiling(5)).toBe(0.7)
    expect(clampToCeiling(0.3)).toBe(0.3)
    expect(clampToCeiling(-1)).toBe(0)
    expect(clampToCeiling(Number.NaN)).toBe(0)
    // The slider's own maximum already sits under the ceiling.
    expect(effectiveMasterGain(1)).toBeLessThanOrEqual(OUTPUT_CEILING.masterGain)
    expect(
      volumeToGain(MIXER_LIMITS.masterGainCap) * MIXER_LIMITS.masterGainCap,
    ).toBeLessThanOrEqual(OUTPUT_CEILING.masterGain)
  })
  it('passes quiet samples unchanged, bends loud ones, never clips or kinks', () => {
    expect(softLimit(0.3)).toBe(0.3)
    expect(softLimit(-0.5)).toBe(-0.5)
    let prev = -1
    for (let x = 0; x <= 20; x += 0.01) {
      const y = softLimit(x)
      expect(y).toBeLessThan(OUTPUT_CEILING.limiterPeak + 1e-12)
      expect(y).toBeGreaterThanOrEqual(prev) // monotonic: no fold back
      // Smooth: no step bigger than the input step.
      if (x > 0) expect(y - prev).toBeLessThanOrEqual(0.0101)
      prev = y
    }
    expect(softLimit(100)).toBeCloseTo(OUTPUT_CEILING.limiterPeak, 6)
    expect(softLimit(-100)).toBeCloseTo(-OUTPUT_CEILING.limiterPeak, 6)
    // A hard clip would leave 0.9 flat from 0.9 up; the curve still rises.
    expect(softLimit(1.2)).toBeGreaterThan(softLimit(0.9))
  })
})

describe('sudden change protection (AMB-2401)', () => {
  it('uses the spec ramp lengths and none longer than 1 second', () => {
    expect(RAMP_MS.slider).toBe(50)
    expect(RAMP_MS.sceneSwitch).toBe(400)
    expect(RAMP_MS.start).toBe(1000)
    expect(RAMP_MS.packOverlap).toBeLessThanOrEqual(200)
    for (const v of Object.values(RAMP_MS)) expect(v).toBeLessThanOrEqual(1000)
    expect(MIXER_LIMITS.crossfadeMs).toBe(RAMP_MS.sceneSwitch)
    expect(MIXER_LIMITS.startRampMs).toBe(RAMP_MS.start)
  })
  it('a start fades in from silence even when the saved gain is high', () => {
    const p = planRamp('start', 0.6, 0.6)
    expect(p.from).toBe(0)
    expect(gainAt(p, 0)).toBe(0)
    expect(gainAt(p, 500)).toBeCloseTo(0.3, 6)
    expect(gainAt(p, 1000)).toBe(0.6)
  })
  it('an interrupted ramp restarts from the current gain, never the old target', () => {
    const first = planRamp('slider', 0, 0.8)
    const midway = gainAt(first, 25)
    const second = planRamp('slider', midway, 0.1)
    expect(second.from).toBe(midway)
    expect(second.from).toBeGreaterThan(0)
    expect(second.from).toBeLessThan(0.8)
  })
  it('a mute completes inside one second', () => {
    const p = planRamp('stop', 0.6, 0)
    expect(gainAt(p, p.ms)).toBe(0)
    expect(p.ms).toBeLessThanOrEqual(1000)
  })
})

describe('headphone and speaker profiles (AMB-2402)', () => {
  it('speakers start 6 dB lower than headphones the first time', () => {
    const p = defaultOutputProfiles(0.6)
    const gainHead = volumeToGain(volumeForOutput(p, 'headphones'))
    const gainSpk = volumeToGain(volumeForOutput(p, 'speakers'))
    expect(levelChangeDb(gainHead, gainSpk)).toBeCloseTo(SPEAKER_OFFSET_DB, 1)
    expect(p.speakers).toBeNull()
  })
  it('an unknown output uses the lower of the two', () => {
    const p = { headphones: 0.6, speakers: 0.3 }
    expect(volumeForOutput(p, 'unknown')).toBe(0.3)
    expect(volumeForOutput({ headphones: 0.2, speakers: 0.5 }, 'unknown')).toBe(0.2)
    expect(volumeForOutput(defaultOutputProfiles(0.6), 'unknown')).toBe(
      speakerVolume(defaultOutputProfiles(0.6)),
    )
  })
  it('remembers a level per output and leaves both alone for unknown', () => {
    let p = defaultOutputProfiles(0.5)
    p = rememberOutputVolume(p, 'speakers', 0.4)
    expect(p).toEqual({ headphones: 0.5, speakers: 0.4 })
    expect(rememberOutputVolume(p, 'unknown', 0.1)).toBe(p)
    // The same value for both is allowed and kept.
    p = rememberOutputVolume(p, 'headphones', 0.4)
    expect(p).toEqual({ headphones: 0.4, speakers: 0.4 })
  })
  it('both profiles respect the slider cap', () => {
    const p = { headphones: 5, speakers: 9 }
    expect(volumeForOutput(p, 'headphones')).toBeLessThanOrEqual(MIXER_LIMITS.masterGainCap)
    expect(volumeForOutput(p, 'speakers')).toBeLessThanOrEqual(MIXER_LIMITS.masterGainCap)
  })
  it('reads corrupt storage as the defaults and classifies labels', () => {
    expect(parseOutputProfiles('{oops')).toEqual(defaultOutputProfiles())
    expect(parseOutputProfiles(null)).toEqual(defaultOutputProfiles())
    expect(classifyOutputLabel('Default - AirPods Pro')).toBe('headphones')
    expect(classifyOutputLabel('MacBook Speakers')).toBe('speakers')
    expect(classifyOutputLabel('')).toBe('unknown')
    expect(classifyOutputLabel('USB Audio Device')).toBe('unknown')
  })
})

describe('loud marker (AMB-2403)', () => {
  it('sits at a fixed point inside the track and flags values above it', () => {
    const m = loudMarker(0.3)
    expect(m.position).toBeGreaterThan(0)
    expect(m.position).toBeLessThan(1)
    expect(m.above).toBe(false)
    expect(loudMarker(LOUD_MARKER_VOLUME + 0.01).above).toBe(true)
    expect(loudMarker(0.3).position).toBe(loudMarker(0.8).position)
  })
  it('is hidden when the system volume is known to be low', () => {
    expect(loudMarker(0.7, { systemQuiet: true }).visible).toBe(false)
    expect(loudMarker(0.7).visible).toBe(true)
  })
})

/** Renders a mix offline: 16 kHz, 3 s, deterministic seeds. */
const RATE = 16000
const SAMPLES = RATE * 3
const cache = new Map<string, Float32Array>()
function render(sound: string, seed: number | undefined, intensity = 1): Float32Array {
  const key = `${sound}:${seed ?? 1}:${intensity}`
  let buf = cache.get(key)
  if (!buf) {
    // Left channel is enough for level: tonal generators differ only in pitch offset.
    buf = renderSound(sound, SAMPLES, RATE, seed ?? 1, intensity).channels[0]!
    cache.set(key, buf)
  }
  return buf
}

function maxMix(ids: string[]): MixerState {
  return {
    ...createMixerState(),
    masterVolume: 1,
    channels: ids.slice(0, MIXER_LIMITS.maxChannels).map((sound) => ({
      sound,
      volume: 1,
      on: true,
    })),
  }
}

describe('offline output measurement (AMB-2405)', () => {
  const headroom = (s: MixerState) => headroomScale(s)

  it('every bundled preset at maximum master stays under the peak and RMS limits', () => {
    for (const preset of BUILTIN_PRESETS) {
      const state: MixerState = {
        ...createMixerState(),
        masterVolume: 1,
        channels: preset.channels.map((c) => ({ ...c, on: true })),
      }
      const out = measureLevel(mixDown(state, render, headroom(state)))
      expect(out.peak, `${preset.id} peak`).toBeLessThan(MEASURE_LIMITS.peak)
      expect(out.rms, `${preset.id} rms`).toBeLessThan(MEASURE_LIMITS.rms)
    }
  })

  it('all channels at full volume and brightest intensity stay under the limits', () => {
    const state = maxMix(soundIds())
    const out = measureLevel(mixDown(state, render, headroom(state)))
    expect(out.peak).toBeLessThan(MEASURE_LIMITS.peak)
    expect(out.rms).toBeLessThan(MEASURE_LIMITS.rms)
  })

  it('each generator alone, at full volume, master maximum and intensity 1, is under the limits', () => {
    for (const id of soundIds()) {
      const state = maxMix([id])
      const out = measureLevel(mixDown(state, render, headroom(state)))
      expect(out.peak, `${id} peak`).toBeLessThan(MEASURE_LIMITS.peak)
      expect(out.rms, `${id} rms`).toBeLessThan(MEASURE_LIMITS.rms)
    }
  })

  it('no generator is more than 1 dB louder than its stored baseline', () => {
    for (const id of soundIds()) {
      const base = VOLUME_BASELINES[id]
      expect(base, `${id} needs a baseline in tests/volume-baselines.ts`).toBeDefined()
      const state = maxMix([id])
      const out = measureLevel(mixDown(state, render, headroom(state)))
      expect(levelChangeDb(base!.peak, out.peak), `${id} peak`).toBeLessThanOrEqual(
        MEASURE_LIMITS.regressionDb,
      )
      expect(levelChangeDb(base!.rms, out.rms), `${id} rms`).toBeLessThanOrEqual(
        MEASURE_LIMITS.regressionDb,
      )
    }
  })

  it('measures levels and decibel change correctly', () => {
    expect(measureLevel([0, 0.5, -1, 0.5])).toEqual({ peak: 1, rms: Math.sqrt(1.5 / 4) })
    expect(measureLevel([])).toEqual({ peak: 0, rms: 0 })
    expect(levelChangeDb(0.5, 1)).toBeCloseTo(6.02, 2)
  })
})

describe('what the app does not claim about hearing (AMB-2406)', () => {
  const catalogs: Record<string, Record<string, string>>[] = [
    { en: en as Record<string, string> },
    { ar: ar as Record<string, string> },
  ]
  it('has every volume key in both languages', () => {
    for (const key of VOLUME_COPY_KEYS) {
      expect((en as Record<string, string>)[key], key).toBeTruthy()
      expect((ar as Record<string, string>)[key], key).toBeTruthy()
    }
  })
  it('uses no protection, medical, duration or advice wording', () => {
    for (const c of catalogs) {
      const cat = Object.values(c)[0]!
      for (const key of VOLUME_COPY_KEYS) expect(cat[key], key).not.toMatch(VOLUME_COPY_BANNED)
    }
  })
  it('names the device volume and headphones as the real factor, in two sentences', () => {
    const note = (en as Record<string, string>)['audio.volume.limitNote']!
    expect(note).toMatch(/device volume/i)
    expect(note).toMatch(/headphones/i)
    expect(note.split(/[.!?](\s|$)/).filter((s) => s.trim().length > 1).length).toBe(2)
  })
})

describe('AMB-2406 banned wording covers every spec term', () => {
  it.each([
    'hearing loss',
    'decibel',
    'audiological',
    'audiogram',
    'safe level',
    'protects your hearing',
  ])('refuses "%s"', (term) => {
    expect(VOLUME_COPY_BANNED.test(term)).toBe(true)
  })
})
