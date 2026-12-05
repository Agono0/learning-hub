/**
 * Learning HUB — Place and event generators (AMB-020.3): fireplace, campfire,
 * chimes, crickets, birds, keyboard, pages, train, night forest, library hum.
 *
 * Event-driven textures: a noise bed plus sparse seeded events (crackles,
 * chirps, taps). Intensity thins or thickens the event pattern; the seed
 * decides which events exist, so a restored scene keeps its character.
 */
import type { RenderContext, RenderedLoop, SoundGenerator } from './types'
import { LOOP_SEAM_MS } from './types'
import {
  addDecaySine,
  addImpulseEvents,
  applyLoopCrossfade,
  fillBrownNoise,
  fillPinkNoise,
  lowpassInPlace,
  mixInto,
  normalizePeak,
  scaleInPlace,
} from './synthesis'
import { chance, pick, range } from '../prng'

function mono(render: (ctx: RenderContext) => Float32Array) {
  return (ctx: RenderContext): RenderedLoop => {
    const samples = render(ctx)
    applyLoopCrossfade(samples, ctx.sampleRate, LOOP_SEAM_MS)
    normalizePeak(samples)
    return { channels: [samples], stereoImage: false }
  }
}

function fire(crackleRate: number, bedCutoff: number) {
  return mono(({ numSamples, sampleRate, rand, intensity }) => {
    const out = new Float32Array(numSamples)
    fillBrownNoise(out, rand)
    lowpassInPlace(out, sampleRate, bedCutoff)
    scaleInPlace(out, 0.5)
    const crackle = new Float32Array(numSamples)
    addImpulseEvents(crackle, rand, sampleRate, crackleRate, 12, intensity)
    mixInto(out, crackle, 1.4)
    return out
  })
}

export const fireplace = define('fireplace', 'place', 4, 0.2, fire(26, 500))
export const campfire = define('campfire', 'place', 4, 0.2, fire(14, 420))

/** Pentatonic-ish chime set; pleasant in any order. */
const CHIME_FREQS = [523.25, 587.33, 659.25, 783.99, 880.0]

export const windChimes = define(
  'wind_chimes',
  'place',
  6,
  0.14,
  mono(({ numSamples, sampleRate, rand, intensity }) => {
    const out = new Float32Array(numSamples)
    const seconds = numSamples / sampleRate
    const events = Math.max(2, Math.round(seconds * 0.8 * Math.max(0.2, intensity)))
    for (let e = 0; e < events; e++) {
      const at = Math.floor(rand() * (numSamples - sampleRate))
      addDecaySine(
        out,
        at,
        pick(rand, CHIME_FREQS) * pick(rand, [1, 1, 2]),
        range(rand, 1.5, 3.5),
        0.28,
        sampleRate,
      )
      if (chance(rand, 0.4)) {
        addDecaySine(
          out,
          at + Math.floor(sampleRate * 0.08),
          pick(rand, CHIME_FREQS) * 2,
          1.2,
          0.1,
          sampleRate,
        )
      }
    }
    const bed = new Float32Array(numSamples)
    fillPinkNoise(bed, rand)
    lowpassInPlace(bed, sampleRate, 500)
    mixInto(out, bed, 0.12)
    return out
  }),
)

export const crickets = define(
  'crickets',
  'place',
  4,
  0.14,
  mono(({ numSamples, sampleRate, rand, intensity }) => {
    const out = new Float32Array(numSamples)
    // Pulsed chirps around 4.2 kHz with a per-loop base rate and jitter.
    const baseHz = range(rand, 4000, 4600)
    const pulseHz = range(rand, 18, 28)
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate
      const gate = Math.max(0, Math.sin(2 * Math.PI * pulseHz * t))
      out[i] =
        Math.sin(2 * Math.PI * baseHz * t) * Math.pow(gate, 3) * 0.5 * (0.3 + 0.7 * intensity)
    }
    return out
  }),
)

export const birds = define(
  'birds',
  'place',
  5,
  0.15,
  mono(({ numSamples, sampleRate, rand, intensity }) => {
    const out = new Float32Array(numSamples)
    const bed = new Float32Array(numSamples)
    fillPinkNoise(bed, rand)
    lowpassInPlace(bed, sampleRate, 3000)
    mixInto(out, bed, 0.1)
    // FM chirps: short upward frequency sweeps in small clusters.
    const seconds = numSamples / sampleRate
    const clusters = Math.max(1, Math.round(seconds * 0.35 * Math.max(0.15, intensity)))
    for (let c = 0; c < clusters; c++) {
      let at = Math.floor(rand() * (numSamples - sampleRate))
      const chirps = 2 + Math.floor(rand() * 3)
      for (let k = 0; k < chirps; k++) {
        const f0 = range(rand, 2400, 3600)
        const len = Math.floor(sampleRate * range(rand, 0.06, 0.14))
        for (let i = 0; i < len && at + i < numSamples; i++) {
          const t = i / sampleRate
          const sweep = f0 + (i / len) * range(rand, 400, 1200)
          out[at + i] =
            out[at + i]! + Math.sin(2 * Math.PI * sweep * t) * Math.sin((Math.PI * i) / len) * 0.32
        }
        at += len + Math.floor(sampleRate * range(rand, 0.04, 0.12))
      }
    }
    return out
  }),
)

export const keyboardTyping = define(
  'keyboard_typing',
  'place',
  3,
  0.12,
  mono(({ numSamples, sampleRate, rand, intensity }) => {
    const out = new Float32Array(numSamples)
    // Bursty tap pattern: bursts of 3-8 taps, then a pause.
    let i = 0
    while (i < numSamples - sampleRate * 0.05) {
      const taps = 3 + Math.floor(rand() * 6)
      for (let k = 0; k < taps && i < numSamples; k++) {
        const tapLen = Math.floor(sampleRate * 0.012)
        for (let d = 0; d < tapLen && i + d < numSamples; d++) {
          out[i + d] = out[i + d]! + (rand() * 2 - 1) * Math.exp(-d / (tapLen / 4)) * 0.5
        }
        i += Math.floor(sampleRate * range(rand, 0.05, 0.16))
      }
      i += Math.floor((sampleRate * range(rand, 0.4, 2.4)) / Math.max(0.2, intensity))
    }
    lowpassInPlace(out, sampleRate, 5200)
    return out
  }),
)

export const pagesTurning = define(
  'pages_turning',
  'place',
  3,
  0.12,
  mono(({ numSamples, sampleRate, rand, intensity }) => {
    const out = new Float32Array(numSamples)
    const seconds = numSamples / sampleRate
    const swishes = Math.max(1, Math.round(seconds * 0.25 * Math.max(0.15, intensity)))
    for (let s = 0; s < swishes; s++) {
      const start = Math.floor(rand() * (numSamples - sampleRate * 0.6))
      const len = Math.floor(sampleRate * range(rand, 0.25, 0.55))
      for (let i = 0; i < len && start + i < numSamples; i++) {
        const env = Math.sin((Math.PI * i) / len)
        out[start + i] = out[start + i]! + (rand() * 2 - 1) * env * 0.4
      }
    }
    lowpassInPlace(out, sampleRate, 4000)
    return out
  }),
)

export const distantTrain = define(
  'distant_train',
  'place',
  4,
  0.18,
  mono(({ numSamples, sampleRate, rand, intensity }) => {
    const out = new Float32Array(numSamples)
    fillBrownNoise(out, rand)
    lowpassInPlace(out, sampleRate, 220)
    scaleInPlace(out, 0.8)
    // Rhythmic clacks: pairs of thuds with a steady period.
    const period = range(rand, 0.5, 0.7)
    const seconds = numSamples / sampleRate
    for (let t = 0; t < seconds; t += period) {
      for (const off of [0, 0.14]) {
        const at = Math.floor((t + off) * sampleRate)
        const len = Math.floor(sampleRate * 0.05)
        for (let i = 0; i < len && at + i < numSamples; i++) {
          out[at + i] =
            out[at + i]! + (rand() * 2 - 1) * Math.exp(-i / (len / 5)) * 0.35 * intensity
        }
      }
    }
    lowpassInPlace(out, sampleRate, 700)
    return out
  }),
)

export const nightForest = define(
  'night_forest',
  'place',
  6,
  0.16,
  mono((ctx) => {
    const { numSamples, sampleRate, rand } = ctx
    const out = new Float32Array(numSamples)
    fillPinkNoise(out, rand)
    lowpassInPlace(out, sampleRate, 900)
    scaleInPlace(out, 0.35)
    // Sparse cricket layer + an occasional two-tone owl hoot.
    const cricketsBuf = crickets.render(ctx).channels[0]!
    mixInto(out, cricketsBuf, 0.3)
    const hoots = chance(rand, 0.7) ? 1 + Math.floor(rand() * 2) : 0
    for (let h = 0; h < hoots; h++) {
      const at = Math.floor(rand() * (numSamples - sampleRate * 2))
      addDecaySine(out, at, 340, 0.4, 0.25, sampleRate)
      addDecaySine(out, at + Math.floor(sampleRate * 0.5), 300, 0.7, 0.22, sampleRate)
    }
    return out
  }),
)

export const libraryHum = define(
  'library_hum',
  'place',
  3,
  0.12,
  mono(({ numSamples, sampleRate, rand, intensity }) => {
    const out = new Float32Array(numSamples)
    fillPinkNoise(out, rand)
    lowpassInPlace(out, sampleRate, 400)
    scaleInPlace(out, 0.3)
    // 60 Hz mains hum with a soft second harmonic, level follows intensity.
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate
      out[i] =
        out[i]! +
        (Math.sin(2 * Math.PI * 60 * t) * 0.12 + Math.sin(2 * Math.PI * 120 * t) * 0.04) *
          (0.4 + 0.6 * intensity)
    }
    return out
  }),
)

export const singingBowl = define(
  'singing_bowl',
  'place',
  5,
  0.16,
  mono(({ numSamples, sampleRate, rand, intensity }) => {
    const out = new Float32Array(numSamples)
    // One slow bowl cycle per loop: a struck tone with detuned partials
    // beating against each other, decaying into near-silence before the seam.
    const base = range(rand, 180, 220)
    const partials: Array<[number, number]> = [
      [1, 0.5],
      [2.02, 0.22],
      [2.98, 0.1],
    ]
    const strikeAt = Math.floor(sampleRate * 0.05)
    for (const [mult, amp] of partials) {
      addDecaySine(out, strikeAt, base * mult, 6, amp * (0.4 + 0.6 * intensity), sampleRate)
    }
    return out
  }),
)

export const cafeAmbience = define(
  'cafe_ambience',
  'place',
  4,
  0.14,
  mono(({ numSamples, sampleRate, rand, intensity }) => {
    const out = new Float32Array(numSamples)
    fillPinkNoise(out, rand)
    // Warm band: highpass then lowpass approximates the existing bandpass.
    lowpassInPlace(out, sampleRate, 1800)
    scaleInPlace(out, 0.8)
    // Murmur: slow random amplitude walk, like distant conversation.
    let murmur = 0.5
    const step = Math.floor(sampleRate / 8)
    for (let i = 0; i < numSamples; i++) {
      if (i % step === 0) murmur = Math.min(1, Math.max(0.2, murmur + (rand() - 0.5) * 0.4))
      out[i] = out[i]! * murmur
    }
    addImpulseEvents(out, rand, sampleRate, 2, 30, intensity)
    return out
  }),
)

function define(
  id: string,
  family: SoundGenerator['family'],
  estimatedNodes: number,
  defaultVolume: number,
  render: SoundGenerator['render'],
): SoundGenerator {
  return {
    id,
    family,
    estimatedNodes,
    defaultVolume,
    nameKey: `audio.sound.${id}.name`,
    descriptionKey: `audio.sound.${id}.description`,
    render,
  }
}
