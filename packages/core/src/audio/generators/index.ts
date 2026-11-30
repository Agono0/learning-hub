/**
 * Learning HUB — Sound generator registry (AMB-101, AMB-020.3).
 *
 * One registry lists every synthesized sound: the ten legacy presets plus the
 * new ambient sounds. The mixer, the sound picker and the tests all read this
 * list, so adding a sound is a one-line change here plus its catalog strings
 * (rule 7: "Adding a generator requires a seam test, a cost line and a
 * translated name before merge" — the registry test enforces all three).
 */
import { MAX_GENERATOR_NODES, type SoundFamily, type SoundGenerator } from './types'
import {
  brownNoise,
  pinkNoise,
  rainAmbience,
  rainOnWindow,
  thunderStorm,
  waves,
  whiteNoise,
  wind,
} from './textures'
import {
  birds,
  cafeAmbience,
  campfire,
  crickets,
  distantTrain,
  fireplace,
  keyboardTyping,
  libraryHum,
  nightForest,
  pagesTurning,
  singingBowl,
  windChimes,
} from './places'
import { alphaFlow10, gammaFocus40, thetaMeditation6 } from './tonal'
import { createRandom } from '../prng'

export * from './types'
export * from './synthesis'

/** Every registered generator, in stable picker order within families. */
export const SOUND_GENERATORS: readonly SoundGenerator[] = [
  // Noise
  whiteNoise,
  pinkNoise,
  brownNoise,
  // Weather
  rainAmbience,
  rainOnWindow,
  thunderStorm,
  waves,
  wind,
  // Place
  fireplace,
  campfire,
  cafeAmbience,
  libraryHum,
  nightForest,
  birds,
  crickets,
  windChimes,
  keyboardTyping,
  pagesTurning,
  singingBowl,
  distantTrain,
  // Tonal (safety-capped, see ../safety.ts)
  gammaFocus40,
  alphaFlow10,
  thetaMeditation6,
]

const BY_ID = new Map(SOUND_GENERATORS.map((g) => [g.id, g]))

/** Looks up a generator; unknown ids return undefined (channel is marked unavailable). */
export function getGenerator(id: string): SoundGenerator | undefined {
  return BY_ID.get(id)
}

/** Generators of one family, for the grouped sound picker. */
export function generatorsByFamily(family: SoundFamily): SoundGenerator[] {
  return SOUND_GENERATORS.filter((g) => g.family === family)
}

/** All known sound ids. */
export function soundIds(): string[] {
  return SOUND_GENERATORS.map((g) => g.id)
}

/**
 * Validates the registry itself (AMB-101 rules 4 and 7). Throws on:
 * - duplicate ids,
 * - a generator over the node budget,
 * - missing catalog keys.
 * Called by the registry test; a failure there fails the build.
 */
export function assertRegistryValid(): void {
  const seen = new Set<string>()
  for (const g of SOUND_GENERATORS) {
    if (seen.has(g.id)) throw new Error(`duplicate generator id: ${g.id}`)
    seen.add(g.id)
    if (g.estimatedNodes > MAX_GENERATOR_NODES) {
      throw new Error(
        `generator ${g.id} declares ${g.estimatedNodes} nodes (max ${MAX_GENERATOR_NODES})`,
      )
    }
    if (!g.nameKey.startsWith('audio.sound.') || !g.descriptionKey.startsWith('audio.sound.')) {
      throw new Error(`generator ${g.id} is missing catalog keys`)
    }
  }
}

/**
 * Renders one loop for a sound id. Convenience wrapper used by the engine
 * and the tests: seeds the render deterministically.
 */
export function renderSound(
  id: string,
  numSamples: number,
  sampleRate: number,
  seed: number,
  intensity = 1,
): ReturnType<SoundGenerator['render']> {
  const generator = BY_ID.get(id)
  if (!generator) throw new Error(`unknown sound id: ${id}`)
  return generator.render({ numSamples, sampleRate, rand: createRandom(seed), intensity })
}
