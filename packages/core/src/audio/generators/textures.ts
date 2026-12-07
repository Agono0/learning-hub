/**
 * Learning HUB — Noise and weather generators (AMB-020.3, AMB-101).
 *
 * Texture generators built from filtered noise plus seeded impulse events.
 * Every generator renders through the shared helpers so loops are seamless,
 * deterministic per seed, and intensity only shapes the same seeded events.
 */
import type { RenderContext, RenderedLoop, SoundGenerator } from './types'
import { LOOP_SEAM_MS } from './types'
import {
  addImpulseEvents,
  applyLoopCrossfade,
  fillBrownNoise,
  fillPinkNoise,
  fillWhiteNoise,
  highpassInPlace,
  lowpassInPlace,
  mixInto,
  normalizePeak,
  scaleInPlace,
} from './synthesis'

/** Renders a mono loop and applies the mandatory seam crossfade. */
function mono(render: (ctx: RenderContext) => Float32Array) {
  return (ctx: RenderContext): RenderedLoop => {
    const samples = render(ctx)
    applyLoopCrossfade(samples, ctx.sampleRate, LOOP_SEAM_MS)
    normalizePeak(samples)
    return { channels: [samples], stereoImage: false }
  }
}

function noiseLoop(fill: (out: Float32Array, rand: RenderContext['rand']) => void, gain: number) {
  return mono(({ numSamples, rand }) => {
    const out = new Float32Array(numSamples)
    fill(out, rand)
    scaleInPlace(out, gain)
    return out
  })
}

export const whiteNoise = define('white_noise', 'noise', 1, 0.1, noiseLoop(fillWhiteNoise, 0.5))
export const pinkNoise = define('pink_noise', 'noise', 1, 0.15, noiseLoop(fillPinkNoise, 0.9))
export const brownNoise = define('brown_noise', 'noise', 1, 0.2, noiseLoop(fillBrownNoise, 0.7))

export const rainAmbience = define(
  'rain_ambience',
  'weather',
  3,
  0.18,
  mono(({ numSamples, sampleRate, rand, intensity }) => {
    const out = new Float32Array(numSamples)
    fillPinkNoise(out, rand)
    lowpassInPlace(out, sampleRate, 1200)
    addImpulseEvents(out, rand, sampleRate, 40, 3, intensity)
    return out
  }),
)

export const rainOnWindow = define(
  'rain_on_window',
  'weather',
  4,
  0.16,
  mono(({ numSamples, sampleRate, rand, intensity }) => {
    const out = new Float32Array(numSamples)
    fillPinkNoise(out, rand)
    scaleInPlace(out, 0.5)
    lowpassInPlace(out, sampleRate, 2600)
    highpassInPlace(out, sampleRate, 300)
    addImpulseEvents(out, rand, sampleRate, 24, 8, intensity)
    return out
  }),
)

export const thunderStorm = define(
  'thunder_storm',
  'weather',
  4,
  0.22,
  mono(({ numSamples, sampleRate, rand, intensity }) => {
    const out = new Float32Array(numSamples)
    fillBrownNoise(out, rand)
    lowpassInPlace(out, sampleRate, 380)
    // Rolling thunder: sparse, long, loud brown bursts.
    const burst = new Float32Array(numSamples)
    // Windowed: a rolling-thunder burst has to start and end at silence, or each edge is a click
    // (AMB-101). Rain keeps the unwindowed impulse - a drop is meant to tick.
    addImpulseEvents(burst, rand, sampleRate, 0.15 * Math.max(0.2, intensity), 1800, 1, {
      window: true,
    })
    lowpassInPlace(burst, sampleRate, 160)
    mixInto(out, burst, 2.2)
    return out
  }),
)

export const waves = define(
  'waves',
  'weather',
  3,
  0.2,
  mono(({ numSamples, sampleRate, rand, intensity }) => {
    const out = new Float32Array(numSamples)
    fillBrownNoise(out, rand)
    lowpassInPlace(out, sampleRate, 900)
    // Slow swell: one integer number of swell cycles per loop keeps the seam
    // intact even before the crossfade runs.
    const seconds = numSamples / sampleRate
    const cycles = Math.max(1, Math.round(seconds / 6))
    for (let i = 0; i < numSamples; i++) {
      const phase = (i / numSamples) * cycles * 2 * Math.PI
      const swell = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(phase), 2)
      out[i] = out[i]! * swell * (0.5 + 0.5 * intensity)
    }
    return out
  }),
)

export const wind = define(
  'wind',
  'weather',
  3,
  0.18,
  mono(({ numSamples, sampleRate, rand, intensity }) => {
    const out = new Float32Array(numSamples)
    fillPinkNoise(out, rand)
    // Gusts: a slow random walk scales the texture, never restarting it.
    let gust = 0.4
    const step = sampleRate / 20
    for (let i = 0; i < numSamples; i++) {
      if (i % step === 0) gust = Math.min(1, Math.max(0.15, gust + (rand() - 0.5) * 0.3))
      out[i] = out[i]! * gust * (0.4 + 0.6 * intensity)
    }
    lowpassInPlace(out, sampleRate, 800)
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
