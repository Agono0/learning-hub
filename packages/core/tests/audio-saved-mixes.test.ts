/** Saved mixes on the mixer (AMB-205 rules 1, 2, 4, 5 and 7, AMB-202 rule 7). */
import { describe, expect, it } from 'vitest'
import { createMixerState, type MixerState } from '../src/audio/mixer'
import { MAX_SAVED_MIXES } from '../src/audio/layering/presets'
import {
  addSavedMix,
  applyMixToState,
  captureMix,
  parseSavedMixes,
  removeSavedMix,
} from '../src/audio/layering/saved-mixes'

function state(): MixerState {
  return {
    ...createMixerState(),
    masterVolume: 0.42,
    channels: [
      { sound: 'rain', volume: 0.3, on: true, seed: 1 },
      { sound: 'brown-noise', volume: 0.5, on: false, seed: 2 },
    ],
  }
}

describe('saved mixes', () => {
  it('captures sound, gain and state only, with a trimmed name', () => {
    expect(captureMix('  Rainy  ', state())).toEqual({
      name: 'Rainy',
      layers: [
        { kind: 'rain', gain: 0.3, on: true },
        { kind: 'brown-noise', gain: 0.5, on: false },
      ],
    })
  })

  it('refuses an empty name and a mix with no channels', () => {
    expect(addSavedMix([], captureMix('  ', state()))).toEqual({
      kind: 'refused',
      reason: 'empty-name',
    })
    expect(addSavedMix([], captureMix('x', { ...state(), channels: [] }))).toEqual({
      kind: 'refused',
      reason: 'no-channels',
    })
  })

  it('refuses an eleventh mix but lets a name be replaced at the cap', () => {
    let list = [] as ReturnType<typeof captureMix>[]
    for (let i = 0; i < MAX_SAVED_MIXES; i++) {
      const result = addSavedMix(list, captureMix(`m${i}`, state()))
      if (result.kind !== 'saved') throw new Error('expected saved')
      list = result.mixes
    }
    expect(addSavedMix(list, captureMix('extra', state()))).toEqual({
      kind: 'refused',
      reason: 'at-cap',
    })
    const again = addSavedMix(list, captureMix('m3', state()))
    expect(again.kind === 'saved' && again.replaced).toBe(true)
    expect(again.kind === 'saved' && again.mixes).toHaveLength(MAX_SAVED_MIXES)
  })

  it('removes one mix by name', () => {
    const list = [captureMix('a', state()), captureMix('b', state())]
    expect(removeSavedMix(list, 'a').map((m) => m.name)).toEqual(['b'])
  })

  it('applies over the channels, skips and names a missing sound, keeps the master volume', () => {
    const mix = captureMix('Mix', state())
    const target = { ...state(), channels: [], masterVolume: 0.9 }
    let n = 100
    const applied = applyMixToState(target, mix, ['rain'], () => n++)
    expect(applied.missing).toEqual(['brown-noise'])
    expect(applied.state.channels).toEqual([{ sound: 'rain', volume: 0.3, on: true, seed: 100 }])
    expect(applied.state.masterVolume).toBe(0.9)
  })

  it('parses a stored list and drops malformed entries', () => {
    expect(parseSavedMixes(null)).toEqual([])
    expect(parseSavedMixes('nope')).toEqual([])
    const raw = JSON.stringify([
      { name: 'ok', layers: [{ kind: 'rain', gain: 0.2, on: true }, { kind: 3 }] },
      { name: '', layers: [] },
      7,
    ])
    expect(parseSavedMixes(raw)).toEqual([
      { name: 'ok', layers: [{ kind: 'rain', gain: 0.2, on: true }] },
    ])
  })
})
