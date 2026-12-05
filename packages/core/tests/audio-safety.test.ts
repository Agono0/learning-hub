import { describe, expect, it } from 'vitest'
import {
  addChannel,
  createMixerState,
  setMasterVolume,
  volumeToGain,
  type MixerState,
} from '../src/audio/mixer'
import {
  TONAL_MASTER_THRESHOLD,
  TONAL_VOLUME_CAP,
  applySafetyCaps,
  applySafetyCapsToMixer,
  enforceTonalMasterRule,
  isTonalSound,
  safeChannelGain,
} from '../src/audio/safety'

const withChannel = (sound: string, volume: number, on = true): MixerState =>
  (addChannel(createMixerState(), { sound, volume, on }) as { state: MixerState }).state

describe('tonal and binaural safety (AMB-105)', () => {
  it('marks exactly the three tonal presets', () => {
    expect(isTonalSound('gamma_focus_40hz')).toBe(true)
    expect(isTonalSound('alpha_flow_10hz')).toBe(true)
    expect(isTonalSound('theta_meditation_6hz')).toBe(true)
    expect(isTonalSound('rain_ambience')).toBe(false)
  })

  it('caps tonal channel volume at 0.4 wherever it comes from', () => {
    // Presets and imports go through the same pure function (acceptance:
    // caps cannot be exceeded by presets or imports).
    expect(applySafetyCaps({ sound: 'gamma_focus_40hz', volume: 1, on: true }).volume).toBe(
      TONAL_VOLUME_CAP,
    )
    expect(applySafetyCaps({ sound: 'waves', volume: 1, on: true }).volume).toBe(1)
    const state = applySafetyCapsToMixer(withChannel('alpha_flow_10hz', 0.9))
    expect(state.channels[0]!.volume).toBe(TONAL_VOLUME_CAP)
  })

  it('reports the capped gain for meters and the peak estimator', () => {
    expect(safeChannelGain({ sound: 'theta_meditation_6hz', volume: 1, on: true })).toBeCloseTo(
      volumeToGain(TONAL_VOLUME_CAP),
    )
  })

  it('lowers the master instead of muting when tonal plays above 0.7 (rule 4)', () => {
    const state = setMasterVolume(withChannel('gamma_focus_40hz', 0.3), 0.8)
    const adjusted = enforceTonalMasterRule(state)
    expect(adjusted.lowered).toBe(true)
    expect(adjusted.state.masterVolume).toBeCloseTo(TONAL_MASTER_THRESHOLD)
    // Tonal channel stays on — the app says it lowered the master.
    expect(adjusted.state.channels[0]!.on).toBe(true)
  })

  it('leaves the master alone without an active tonal channel', () => {
    const state = setMasterVolume(withChannel('waves', 0.5), 0.8)
    expect(enforceTonalMasterRule(state).lowered).toBe(false)
    const paused = setMasterVolume(withChannel('gamma_focus_40hz', 0.3, false), 0.8)
    expect(enforceTonalMasterRule(paused).lowered).toBe(false)
  })
})
