/**
 * Learning HUB — Mixer presets and scene binding (AMB-103).
 *
 * A mixer preset stores channel settings only — never the background or the
 * timer (rule 1) — so a preset can be shared across scenes without dragging
 * their visuals along. Presets live in the synced store; this module is the
 * pure model: apply, diff, edit-in-use policy and bilingual search.
 *
 * Preset names are direction-neutral text and are searchable in English and
 * Arabic (rule 7); matching goes through the shared normalizer so an Arabic
 * query without diacritics still matches a name that has them.
 */
import { MIXER_LIMITS, type MixerChannel, type MixerState } from './mixer'
import { normalizeForSearch } from '../i18n/normalize'

/** A saved mixer state (channels only, AMB-103 rule 1). */
export interface MixerPreset {
  id: string
  name: string
  channels: MixerChannel[]
  createdAt: string
}

/** Maximum presets shown in the sound-bar menu before search (rule 2). */
export const PRESET_MENU_LIMIT = 12

/** Creates a preset from the current mixer, keeping channels only. */
export function presetFromMixer(
  id: string,
  name: string,
  mixer: MixerState,
  createdAt: string,
): MixerPreset {
  return {
    id,
    name,
    // Deep copy so later mixer edits never mutate the stored preset.
    channels: mixer.channels.map((c) => ({ ...c })),
    createdAt,
  }
}

/**
 * Applies a preset to a mixer state. Master volume is kept (rule 3: switching
 * presets crossfades over 600 ms and keeps the master volume).
 */
export function applyPreset(mixer: MixerState, preset: MixerPreset): MixerState {
  return {
    ...mixer,
    channels: preset.channels.slice(0, MIXER_LIMITS.maxChannels).map((c) => ({ ...c })),
  }
}

/** True when two channel lists produce the same audible result. */
export function channelsEqual(a: MixerChannel[], b: MixerChannel[]): boolean {
  if (a.length !== b.length) return false
  const key = (c: MixerChannel) => `${c.sound}|${c.volume}|${c.on}|${c.pan ?? ''}`
  const ka = a.map(key).sort()
  const kb = b.map(key).sort()
  return ka.every((k, i) => k === kb[i])
}

/**
 * What to do when the user edits a preset that scenes already use
 * (rule 5: ask whether to update those scenes or save a copy). The UI turns
 * this into a dialog; the model just names the decision.
 */
export type EditInUseDecision = 'update-scenes' | 'save-copy' | 'cancel'

export function editInUsePrompt(sceneCount: number): { needsChoice: boolean; sceneCount: number } {
  return { needsChoice: sceneCount > 0, sceneCount }
}

/**
 * What deleting an in-use preset means (rule 6): scenes keep their current
 * channels; the preset is only marked removed. Pure helper so UI and sync
 * agree on the outcome.
 */
export function deletePresetOutcome(): { scenesKeepChannels: true; markRemoved: true } {
  return { scenesKeepChannels: true, markRemoved: true }
}

/**
 * Searches presets by name in English and Arabic (rule 7, SET-002 style
 * matching). Normalized substring match; returns presets in menu order.
 */
export function searchPresets(presets: readonly MixerPreset[], query: string): MixerPreset[] {
  const q = normalizeForSearch(query)
  if (!q) return presets.slice(0, PRESET_MENU_LIMIT)
  return presets.filter((p) => normalizeForSearch(p.name).includes(q))
}

/** The two built-in presets shipped with the app (AMB-020.5). */
export const BUILTIN_PRESETS: readonly MixerPreset[] = [
  {
    id: 'builtin-rainy-cafe',
    name: 'Rainy cafe',
    createdAt: 'builtin',
    channels: [
      { sound: 'rain_on_window', volume: 0.4, on: true },
      { sound: 'cafe_ambience', volume: 0.3, on: true },
      { sound: 'keyboard_typing', volume: 0.12, on: false },
    ],
  },
  {
    id: 'builtin-night-study',
    name: 'Night study',
    createdAt: 'builtin',
    channels: [
      { sound: 'night_forest', volume: 0.35, on: true },
      { sound: 'brown_noise', volume: 0.25, on: true },
      { sound: 'fireplace', volume: 0.2, on: false },
    ],
  },
]
