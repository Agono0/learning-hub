import { describe, expect, it } from 'vitest'
import {
  BUILTIN_PRESETS,
  PRESET_MENU_LIMIT,
  applyPreset,
  channelsEqual,
  deletePresetOutcome,
  editInUsePrompt,
  presetFromMixer,
  searchPresets,
  type MixerPreset,
} from '../src/audio/presets'
import { createMixerState } from '../src/audio/mixer'

describe('mixer presets (AMB-103)', () => {
  const mixer = () => ({
    ...createMixerState(),
    masterVolume: 0.5,
    channels: [
      { sound: 'rain_ambience', volume: 0.4, on: true, seed: 3 },
      { sound: 'cafe_ambience', volume: 0.2, on: false },
    ],
  })

  it('stores channels only — never background or timer (rule 1)', () => {
    const preset = presetFromMixer('p', 'Focus', mixer(), 't')
    expect(Object.keys(preset).sort()).toEqual(['channels', 'createdAt', 'id', 'name'])
    expect(preset.channels).toHaveLength(2)
  })

  it('deep-copies channels so later edits do not mutate the preset', () => {
    const state = mixer()
    const preset = presetFromMixer('p', 'Focus', state, 't')
    state.channels[0]!.volume = 0.99
    expect(preset.channels[0]!.volume).toBe(0.4)
  })

  it('compares channel lists audibly (order-insensitive)', () => {
    const [a, b] = mixer().channels
    expect(channelsEqual([a!, b!], [b!, a!])).toBe(true)
    expect(channelsEqual([a!], [b!])).toBe(false)
    expect(channelsEqual([{ ...a!, seed: 999 }], [{ ...a!, seed: 1 }])).toBe(true)
  })

  it('edit-in-use asks only when scenes use the preset (rule 5)', () => {
    expect(editInUsePrompt(0).needsChoice).toBe(false)
    expect(editInUsePrompt(3)).toEqual({ needsChoice: true, sceneCount: 3 })
  })

  it('deleting an in-use preset keeps scene channels and marks removal (rule 6)', () => {
    expect(deletePresetOutcome()).toEqual({ scenesKeepChannels: true, markRemoved: true })
  })

  it('searches names in English and Arabic (rule 7)', () => {
    const presets: MixerPreset[] = [
      { id: '1', name: 'Rainy cafe', channels: [], createdAt: 't' },
      { id: '2', name: 'مذاكرة الليل', channels: [], createdAt: 't' },
    ]
    expect(searchPresets(presets, 'rainy').map((p) => p.id)).toEqual(['1'])
    expect(searchPresets(presets, 'مذاكره').map((p) => p.id)).toEqual(['2'])
    expect(searchPresets(presets, '')).toHaveLength(2)
  })

  it('menus cap at the preset limit, then search takes over (rule 2)', () => {
    const many: MixerPreset[] = Array.from({ length: 20 }, (_, i) => ({
      id: `p${i}`,
      name: `Preset ${i}`,
      channels: [],
      createdAt: 't',
    }))
    expect(searchPresets(many, '')).toHaveLength(PRESET_MENU_LIMIT)
    expect(searchPresets(many, 'Preset 19').map((p) => p.id)).toEqual(['p19'])
  })

  it('built-in presets apply cleanly and keep the master volume', () => {
    for (const preset of BUILTIN_PRESETS) {
      const state = applyPreset({ ...createMixerState(), masterVolume: 0.42 }, preset)
      expect(state.masterVolume).toBe(0.42)
      expect(state.channels.length).toBeGreaterThan(0)
    }
  })
})
