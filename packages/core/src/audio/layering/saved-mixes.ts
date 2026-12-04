/**
 * Saved mixes on the mixer (spec 08 file 32, AMB-205, AMB-202). The pure half of the saved-mix
 * list the ambient mixer shows: capture the current channels as a named mix, apply a mix over the
 * current channels without touching the master volume (rule 5), and name the sounds a mix holds
 * that this device cannot play (rule 4). A channel's sound id is the mix layer's `kind`.
 */
import { MIXER_LIMITS, type MixerChannel, type MixerState } from '../mixer'
import { MAX_SAVED_MIXES, applyWithMissing, canSaveAnother, save, type SavedMix } from './presets'

/** The mix name is stored trimmed and at most this long. */
export const MAX_MIX_NAME_LENGTH = 40

export type SaveMixResult =
  | { kind: 'saved'; mixes: SavedMix[]; replaced: boolean }
  | { kind: 'refused'; reason: 'empty-name' | 'at-cap' | 'no-channels' }

/** Rule 1: the current channels as a mix, layers, gains and states only. */
export function captureMix(name: string, state: MixerState): SavedMix {
  return save(
    name.trim().slice(0, MAX_MIX_NAME_LENGTH),
    state.channels.map((channel) => ({
      kind: channel.sound,
      gain: channel.volume,
      on: channel.on,
    })),
  )
}

/**
 * Rule 2: adds a mix to the list. A name already in the list is replaced in place and does not
 * count against the cap of ten.
 */
export function addSavedMix(existing: SavedMix[], mix: SavedMix): SaveMixResult {
  if (mix.name.length === 0) return { kind: 'refused', reason: 'empty-name' }
  if (mix.layers.length === 0) return { kind: 'refused', reason: 'no-channels' }
  const index = existing.findIndex((entry) => entry.name === mix.name)
  if (index >= 0) {
    const mixes = existing.map((entry, at) => (at === index ? mix : entry))
    return { kind: 'saved', mixes, replaced: true }
  }
  if (!canSaveAnother(existing.length).allowed) return { kind: 'refused', reason: 'at-cap' }
  return { kind: 'saved', mixes: [...existing, mix], replaced: false }
}

/** Rule 7: the confirmed delete. */
export function removeSavedMix(existing: SavedMix[], name: string): SavedMix[] {
  return existing.filter((entry) => entry.name !== name)
}

export interface AppliedMix {
  state: MixerState
  /** Sounds the mix holds that are not available here, named once (rule 4). */
  missing: string[]
}

/**
 * Rules 4 and 5: replaces the channels with the mix's available layers (at most the mixer's
 * channel cap) and leaves the master volume, the ducking switch and every other field alone.
 * `seed` gives each channel its own generator seed.
 */
export function applyMixToState(
  state: MixerState,
  mix: SavedMix,
  available: string[],
  seed: () => number,
): AppliedMix {
  const { applied, missing } = applyWithMissing({ mix, available })
  const channels: MixerChannel[] = applied.slice(0, MIXER_LIMITS.maxChannels).map((layer) => ({
    sound: layer.kind,
    volume: Math.min(1, Math.max(0, layer.gain)),
    on: layer.on,
    seed: seed(),
  }))
  return { state: { ...state, channels }, missing }
}

/** Reads the stored list back, dropping anything that is not a well-formed mix. */
export function parseSavedMixes(raw: string | null): SavedMix[] {
  if (!raw) return []
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(parsed)) return []
  const mixes: SavedMix[] = []
  for (const entry of parsed) {
    if (typeof entry !== 'object' || entry === null) continue
    const { name, layers } = entry as { name?: unknown; layers?: unknown }
    if (typeof name !== 'string' || name.length === 0 || !Array.isArray(layers)) continue
    const clean: SavedMix['layers'] = []
    for (const layer of layers) {
      if (typeof layer !== 'object' || layer === null) continue
      const { kind, gain, on } = layer as { kind?: unknown; gain?: unknown; on?: unknown }
      if (typeof kind !== 'string' || typeof gain !== 'number' || !Number.isFinite(gain)) continue
      clean.push({ kind, gain, on: on === true })
    }
    mixes.push({ name: name.slice(0, MAX_MIX_NAME_LENGTH), layers: clean })
    if (mixes.length >= MAX_SAVED_MIXES) break
  }
  return mixes
}
