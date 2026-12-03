import { describe, expect, it } from 'vitest'
import {
  MIXER_LIMITS,
  addChannel,
  clampMasterVolume,
  createMixerState,
  estimatePeakGain,
  gainToVolume,
  headroomScale,
  panGains,
  removeChannel,
  replaceChannel,
  reseedChannels,
  resetChannels,
  setChannelVolume,
  setMasterVolume,
  toggleChannel,
  volumeToGain,
  type MixerChannel,
} from '../src/audio/mixer'
import { applyPreset, presetFromMixer } from '../src/audio/presets'

const chan = (sound: string, volume = 0.5, on = true): MixerChannel => ({ sound, volume, on })

describe('audio mixer model (AMB-020, AMB-100)', () => {
  it('maps volume through the perceptual square curve (rule 1)', () => {
    expect(volumeToGain(0)).toBe(0)
    expect(volumeToGain(1)).toBe(1)
    // Half slider travel sounds about half as loud → gain 0.25.
    expect(volumeToGain(0.5)).toBeCloseTo(0.25)
    expect(volumeToGain(0.7)).toBeCloseTo(0.49)
    expect(gainToVolume(volumeToGain(0.42))).toBeCloseTo(0.42)
    // Out-of-range input is clamped, never amplified.
    expect(volumeToGain(2)).toBe(1)
    expect(volumeToGain(-1)).toBe(0)
  })

  it('caps the master at 0.8 of full scale (rule 2)', () => {
    expect(clampMasterVolume(1)).toBe(0.8)
    expect(clampMasterVolume(0.5)).toBe(0.5)
    const state = setMasterVolume(createMixerState(), 1)
    expect(state.masterVolume).toBe(MIXER_LIMITS.masterGainCap)
  })

  it('keeps toggle and crossfade ramp minimums in the model constants', () => {
    // The engine reads these; the test pins the spec values (rule 3, AMB-103).
    expect(MIXER_LIMITS.minToggleRampMs).toBeGreaterThanOrEqual(80)
    expect(MIXER_LIMITS.crossfadeMs).toBe(400)
    expect(MIXER_LIMITS.resumeRampMs).toBe(400)
  })

  it('never clips: headroom scale keeps the estimated peak at or below 1', () => {
    let state = createMixerState()
    for (let i = 0; i < MIXER_LIMITS.maxChannels; i++) {
      const r = addChannel(state, chan(`sound-${i}`, 1), () => 0.5)
      expect(r.kind).toBe('added')
      state = r.state
    }
    state = setMasterVolume(state, 0.8)
    const scaled = estimatePeakGain(state) * headroomScale(state)
    expect(scaled).toBeLessThanOrEqual(1)
    // Quiet defaults need no scaling.
    const quiet = setMasterVolume(
      { ...createMixerState(), channels: [chan('rain_ambience', 0.18)] },
      0.5,
    )
    expect(headroomScale(quiet)).toBe(1)
  })

  it('asks before replacing when a ninth channel is added (rule 7)', () => {
    let state = createMixerState()
    for (let i = 0; i < MIXER_LIMITS.maxChannels; i++) {
      state = (addChannel(state, chan(`s${i}`), () => 0.5) as { state: typeof state }).state
    }
    const result = addChannel(state, chan('incoming'))
    expect(result.kind).toBe('replace-required')
    if (result.kind === 'replace-required') {
      expect(result.candidates).toHaveLength(MIXER_LIMITS.maxChannels)
      // Nothing was dropped silently.
      expect(result.state.channels).toHaveLength(MIXER_LIMITS.maxChannels)
      const replaced = replaceChannel(result.state, 's3', chan('incoming'), () => 0.5)
      expect(replaced.channels.some((c) => c.sound === 'incoming')).toBe(true)
      expect(replaced.channels.some((c) => c.sound === 's3')).toBe(false)
    }
  })

  it('re-adding the same sound updates it in place', () => {
    let state = createMixerState()
    state = (addChannel(state, chan('rain_ambience', 0.2)) as { state: typeof state }).state
    state = (addChannel(state, chan('rain_ambience', 0.6)) as { state: typeof state }).state
    expect(state.channels).toHaveLength(1)
    expect(state.channels[0]!.volume).toBe(0.6)
  })

  it('toggle, volume, remove and reset update channels immutably', () => {
    let state = createMixerState()
    state = (addChannel(state, chan('waves')) as { state: typeof state }).state
    const before = state.channels
    state = toggleChannel(state, 'waves', false)
    expect(state.channels[0]!.on).toBe(false)
    expect(before[0]!.on).toBe(true)
    state = setChannelVolume(state, 'waves', 3)
    expect(state.channels[0]!.volume).toBe(1)
    state = removeChannel(state, 'waves')
    expect(state.channels).toHaveLength(0)
    state = resetChannels(addChannel(state, chan('wind')) as never as typeof state)
    expect(state.channels).toHaveLength(0)
  })

  it('re-seeds channels per session unless the scene keeps seeds (rule 4)', () => {
    let state = createMixerState()
    state = (addChannel(state, { ...chan('wind'), seed: 7 }) as { state: typeof state }).state
    const reseeded = reseedChannels(state, () => 0.999)
    expect(reseeded.channels[0]!.seed).not.toBe(7)
    const kept = reseedChannels(state, () => 0.999, true)
    expect(kept.channels[0]!.seed).toBe(7)
  })

  it('preset apply keeps the master volume (AMB-103 rule 3)', () => {
    let state = setMasterVolume(createMixerState(), 0.6)
    state = (addChannel(state, chan('wind')) as { state: typeof state }).state
    const preset = presetFromMixer('p1', 'Calm', state, 'now')
    const louder = setMasterVolume(createMixerState(), 0.3)
    const applied = applyPreset(louder, preset)
    expect(applied.masterVolume).toBe(0.3)
    expect(applied.channels.map((c) => c.sound)).toEqual(['wind'])
  })
})

describe('panGains (AMB-100 rule 6)', () => {
  it('keeps the power constant across the field', () => {
    for (const pan of [-1, -0.5, 0, 0.5, 1]) {
      const { left, right } = panGains(pan)
      expect(left * left + right * right).toBeCloseTo(1, 10)
    }
  })

  it('centres at equal gains and hard pans to one side', () => {
    const centre = panGains(0)
    expect(centre.left).toBeCloseTo(Math.SQRT1_2, 10)
    expect(centre.right).toBeCloseTo(Math.SQRT1_2, 10)
    const left = panGains(-1)
    expect(left.left).toBeCloseTo(1, 10)
    expect(left.right).toBeCloseTo(0, 10)
    const right = panGains(1)
    expect(right.left).toBeCloseTo(0, 10)
    expect(right.right).toBeCloseTo(1, 10)
  })

  it('clamps an out of range or unusable pan instead of throwing', () => {
    expect(panGains(4)).toEqual(panGains(1))
    expect(panGains(-9)).toEqual(panGains(-1))
    expect(panGains(Number.NaN)).toEqual(panGains(0))
  })
})
