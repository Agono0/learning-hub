/**
 * Learning HUB — Tonal/binaural generators (40 Hz, 10 Hz, 6 Hz presets).
 *
 * These render stereo buffers: the left and right carriers are detuned by
 * the target beat frequency, which is what produces the binaural beat on
 * headphones. They belong to the tonal family and therefore carry the safety
 * caps of `../safety.ts` (AMB-105) — the registry marks them `tonal: true`
 * and the mixer enforces the caps no matter where the channel came from.
 */
import type { RenderContext, RenderedLoop, SoundGenerator } from './types'
import { LOOP_SEAM_MS } from './types'
import { applyLoopCrossfade, normalizePeak } from './synthesis'
import { range } from '../prng'

function binaural(beatHz: number): SoundGenerator['render'] {
  return ({ numSamples, sampleRate, rand }: RenderContext): RenderedLoop => {
    const left = new Float32Array(numSamples)
    const right = new Float32Array(numSamples)
    // Carrier around 200 Hz, detuned L/R by the beat frequency.
    const carrier = 200
    const phaseL = range(rand, 0, 2 * Math.PI)
    const phaseR = range(rand, 0, 2 * Math.PI)
    // Integer cycles per loop for the average frequency keeps the seam small;
    // the mandatory crossfade then removes what remains.
    const seconds = numSamples / sampleRate
    const cyclesL = Math.max(1, Math.round(carrier * seconds))
    const cyclesR = Math.max(1, Math.round((carrier + beatHz) * seconds))
    for (let i = 0; i < numSamples; i++) {
      const t = i / numSamples
      left[i] = Math.sin(2 * Math.PI * cyclesL * t + phaseL) * 0.6
      right[i] = Math.sin(2 * Math.PI * cyclesR * t + phaseR) * 0.6
    }
    applyLoopCrossfade(left, sampleRate, LOOP_SEAM_MS)
    applyLoopCrossfade(right, sampleRate, LOOP_SEAM_MS)
    normalizePeak(left, 0.7)
    normalizePeak(right, 0.7)
    return { channels: [left, right], stereoImage: true }
  }
}

function defineTonal(
  id: string,
  defaultVolume: number,
  render: SoundGenerator['render'],
): SoundGenerator {
  return {
    id,
    family: 'tonal',
    tonal: true,
    // Two oscillators + two gains + merger in the engine.
    estimatedNodes: 5,
    defaultVolume,
    nameKey: `audio.sound.${id}.name`,
    descriptionKey: `audio.sound.${id}.description`,
    render,
  }
}

export const gammaFocus40 = defineTonal('gamma_focus_40hz', 0.12, binaural(40))
export const alphaFlow10 = defineTonal('alpha_flow_10hz', 0.15, binaural(10))
export const thetaMeditation6 = defineTonal('theta_meditation_6hz', 0.12, binaural(6))
