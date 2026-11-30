/**
 * Learning HUB — Generator contract for synthesized sounds (AMB-101).
 *
 * Every ambient sound is a generator with one fixed interface. New sounds are
 * added as generators in the registry, never as special cases in the mixer
 * (AMB-101 rule: "New sounds are added as generators, never as special
 * cases"). Generators are pure sample factories: they render a loopable
 * buffer from (sampleCount, sampleRate, seed, intensity) with no access to
 * the audio context or master gain (rule 1). The web engine wraps the buffer
 * in an `AudioBufferSourceNode` with loop points.
 *
 * Contract rules enforced by tests in `tests/audio-generators.test.ts`:
 * - Deterministic for a given seed (rule 5), which makes the seam test
 *   reproducible.
 * - Seamless at the loop point (rule 2): every buffer ends with an
 *   equal-power crossfade into its own head (`applyLoopCrossfade`).
 * - Intensity changes never restart the texture (rule 3): intensity only
 *   scales/shapes the same seeded events.
 * - No allocation inside an audio callback (rule 6): generators allocate
 *   once, ahead of time, and the engine reuses the buffer.
 * - Each generator declares its estimated node count and the registry
 *   refuses anything above 40 nodes (rule 4).
 */
import type { RandomSource } from '../prng'

/** Sound families used for picker grouping (AMB-101 UI). */
export type SoundFamily = 'noise' | 'weather' | 'place' | 'tonal'

/** Render inputs for one loop buffer. */
export interface RenderContext {
  /** Samples to render. */
  numSamples: number
  /** Output sample rate (buffers are rendered per device rate). */
  sampleRate: number
  /** Deterministic random source for this render. */
  rand: RandomSource
  /** Texture intensity 0..1; shapes density/loudness, never restarts events. */
  intensity: number
}

/**
 * A rendered loop: one Float32Array per output channel. Tonal generators
 * render stereo (binaural offsets); textures render mono.
 */
export interface RenderedLoop {
  channels: Float32Array[]
  /** True when left/right differ on purpose (binaural). */
  stereoImage: boolean
}

/** The generator contract. */
export interface SoundGenerator {
  /** Stable id stored in scene documents (kebab/snake case string). */
  id: string
  /** Message catalog key for the translated name. */
  nameKey: string
  /** Message catalog key for the one-line description. */
  descriptionKey: string
  /** Picker family. */
  family: SoundFamily
  /** Declared Web Audio node count estimate; must be <= MAX_GENERATOR_NODES. */
  estimatedNodes: number
  /** Suggested starting volume 0..1 (before the perceptual curve). */
  defaultVolume: number
  /** True for the tonal/binaural family, which carries safety caps. */
  tonal?: boolean
  /** Renders one seamless loop buffer. */
  render(ctx: RenderContext): RenderedLoop
}

/** Node budget per generator (AMB-101 rule 4). */
export const MAX_GENERATOR_NODES = 40

/** Loop seam crossfade length in milliseconds (AMB-101.2). */
export const LOOP_SEAM_MS = 40
