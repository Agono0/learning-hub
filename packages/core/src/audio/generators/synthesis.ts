/**
 * Learning HUB — Shared DSP helpers for the ambient sound generators.
 *
 * All helpers are pure functions over Float32Array buffers driven by a seeded
 * `RandomSource`, so every texture is deterministic per seed and testable in
 * Node without a browser. None of these allocate inside a render callback;
 * callers allocate buffers once and reuse them (AMB-101 rule 6).
 */
import type { RandomSource } from '../prng'
import { range } from '../prng'

/**
 * Equal-power crossfade that makes the buffer loop without a click at the
 * wrap point. The last `seam` samples are blended toward the *reversed* head
 * of the buffer, so the final sample lands exactly on `samples[0]` and the
 * wrap from `samples[len-1]` back to `samples[0]` is value-continuous for
 * ANY content (AMB-101 rule 2). A plain tail-to-head crossfade cannot
 * guarantee that: the wrap replays the head from sample 0, so the last tail
 * sample must equal `samples[0]` - blending with the head played backwards
 * (the ping-pong trick) makes that true while keeping the blend region
 * sounding like the texture itself. Generators whose content is periodic by
 * construction (tones at integer cycles per loop) already have a near-zero
 * seam; this keeps stochastic content (noise, events) equally clean.
 */
export function applyLoopCrossfade(
  samples: Float32Array,
  sampleRate: number,
  seamMs: number,
): void {
  const seam = Math.min(Math.floor((sampleRate * seamMs) / 1000), samples.length >> 2)
  if (seam <= 0) return
  // Keep a copy of the head; the tail region is blended towards it reversed.
  const head = samples.slice(0, seam)
  const tailStart = samples.length - seam
  for (let i = 0; i < seam; i++) {
    const t = (i + 1) / seam
    const fadeOut = Math.cos(t * Math.PI * 0.5)
    const fadeIn = Math.sin(t * Math.PI * 0.5)
    const reversedHead = head[seam - 1 - i]! // head backwards: ends on samples[0]
    samples[tailStart + i] = samples[tailStart + i]! * fadeOut + reversedHead * fadeIn
  }
}

/** White noise: uniform spectrum, uniform distribution in [-1, 1). */
export function fillWhiteNoise(out: Float32Array, rand: RandomSource): void {
  for (let i = 0; i < out.length; i++) out[i] = rand() * 2 - 1
}

/**
 * Pink noise (1/f) via Voss-McCartney. Equal energy per octave, close to
 * natural ambience. Scaled to stay within [-1, 1].
 */
export function fillPinkNoise(out: Float32Array, rand: RandomSource): void {
  let b0 = 0,
    b1 = 0,
    b2 = 0,
    b3 = 0,
    b4 = 0,
    b5 = 0,
    b6 = 0
  for (let i = 0; i < out.length; i++) {
    const white = rand() * 2 - 1
    b0 = 0.99886 * b0 + white * 0.0555179
    b1 = 0.99332 * b1 + white * 0.0750759
    b2 = 0.969 * b2 + white * 0.153852
    b3 = 0.8665 * b3 + white * 0.3104856
    b4 = 0.55 * b4 + white * 0.5329522
    b5 = -0.7616 * b5 - white * 0.016898
    const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362
    b6 = white * 0.115926
    out[i] = pink * 0.11
  }
}

/** Brownian noise (1/f^2): integrated white noise, deep rumble character. */
export function fillBrownNoise(out: Float32Array, rand: RandomSource): void {
  let last = 0
  for (let i = 0; i < out.length; i++) {
    const white = rand() * 2 - 1
    last = (last + 0.02 * white) / 1.02
    out[i] = last * 3.5
  }
}

/** One-pole lowpass in place. `cutoffHz` relative to `sampleRate`. */
export function lowpassInPlace(samples: Float32Array, sampleRate: number, cutoffHz: number): void {
  const rc = 1 / (2 * Math.PI * cutoffHz)
  const dt = 1 / sampleRate
  const alpha = dt / (rc + dt)
  let prev = 0
  for (let i = 0; i < samples.length; i++) {
    prev = prev + alpha * (samples[i]! - prev)
    samples[i] = prev
  }
}

/**
 * One-pole highpass in place, implemented as input minus its lowpass.
 */
export function highpassInPlace(samples: Float32Array, sampleRate: number, cutoffHz: number): void {
  const low = samples.slice()
  lowpassInPlace(low, sampleRate, cutoffHz)
  for (let i = 0; i < samples.length; i++) samples[i] = samples[i]! - low[i]!
}

/** Peak-normalizes to `peak` (default 0.95) so loops never clip. */
export function normalizePeak(samples: Float32Array, peak = 0.95): void {
  let max = 0
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]!)
    if (a > max) max = a
  }
  if (max <= 1e-6) return
  const scale = peak / max
  if (scale < 1) for (let i = 0; i < samples.length; i++) samples[i] = samples[i]! * scale
}

/**
 * Adds exponentially decaying impulse events (rain droplets, fire crackles,
 * keyboard taps). `densityPerSecond` scales with intensity so a lower
 * intensity thins the same seeded event pattern instead of restarting it.
 */
export function addImpulseEvents(
  out: Float32Array,
  rand: RandomSource,
  sampleRate: number,
  eventsPerSecond: number,
  decayMs: number,
  intensity: number,
  options: { window?: boolean } = {},
): void {
  const decaySamples = Math.max(8, Math.floor((sampleRate * decayMs) / 1000))
  const rate = eventsPerSecond * Math.max(0.05, intensity)
  // A windowed event is exactly zero at its first and last sample (AMB-101). An impulse that
  // jumps from 0 to full amplitude, and stops a few percent above zero, is a click at both edges;
  // a thunder burst is long enough that both edges are audible. The exponential keeps its shape in
  // the middle - only the edges are ramped - so rain drops, which are meant to tick, keep the
  // unwindowed default.
  const attack = Math.max(1, Math.floor(sampleRate * 0.002))
  const release = Math.max(1, Math.floor(decaySamples * 0.25))
  const shape = (d: number): number => {
    if (!options.window) return 1
    if (d < attack) return 0.5 - 0.5 * Math.cos((Math.PI * d) / attack)
    const fromEnd = decaySamples - 1 - d
    if (fromEnd < release) return 0.5 - 0.5 * Math.cos((Math.PI * fromEnd) / release)
    return 1
  }
  for (let i = 0; i < out.length - decaySamples; i++) {
    if (rand() < rate / sampleRate) {
      const amp = range(rand, 0.1, 0.5) * (rand() > 0.5 ? 1 : -1)
      const wobble = range(rand, 0.5, 1.5)
      for (let d = 0; d < decaySamples; d++) {
        out[i + d] = out[i + d]! + amp * Math.exp((-d / decaySamples) * 4 * wobble) * shape(d)
      }
      i += Math.floor(decaySamples * 0.25)
    }
  }
}

/**
 * Adds a decaying sine "ping" (wind chimes, singing bowl harmonics, bird
 * chirp building block) at `startSample`. Returns nothing; mixes into `out`.
 */
export function addDecaySine(
  out: Float32Array,
  startSample: number,
  frequencyHz: number,
  decaySeconds: number,
  amplitude: number,
  sampleRate: number,
): void {
  const total = Math.min(out.length - startSample, Math.floor(decaySeconds * sampleRate))
  if (total <= 0) return
  for (let i = 0; i < total; i++) {
    const t = i / sampleRate
    out[startSample + i] =
      out[startSample + i]! +
      amplitude * Math.sin(2 * Math.PI * frequencyHz * t) * Math.exp(-t / (decaySeconds / 3))
  }
}

/** Scales a buffer in place by a constant. */
export function scaleInPlace(samples: Float32Array, gain: number): void {
  for (let i = 0; i < samples.length; i++) samples[i] = samples[i]! * gain
}

/** Mixes `src` into `dst` with `gain`. */
export function mixInto(dst: Float32Array, src: Float32Array, gain: number): void {
  const n = Math.min(dst.length, src.length)
  for (let i = 0; i < n; i++) dst[i] = dst[i]! + src[i]! * gain
}
