import { describe, expect, it } from 'vitest'
import { MIXER_LIMITS, createMixerState, headroomScale, volumeToGain } from '../src/audio/mixer'
import { createDefaultScene, type Scene } from '../src/ambient/scene'
import {
  applySceneTransition,
  isNoopTransition,
  mixerFromScene,
  planSceneTransition,
  switchScene,
} from '../src/ambient/scene-engine'

function sceneWith(channels: Scene['mixer']['channels'], masterVolume = 0.5): Scene {
  const base = createDefaultScene('scene-1', 'Deep work')
  return { ...base, mixer: { channels, masterVolume, duckingEnabled: true } }
}

const rain = { sound: 'rain_ambience', volume: 0.4, on: true, seed: 7 }
const cafe = { sound: 'cafe_ambience', volume: 0.3, on: true, seed: 11 }
const waves = { sound: 'waves', volume: 0.5, on: true, seed: 13 }

describe('scene engine (AMB-020, AMB-103, AMB-1201)', () => {
  it('fades a new scene in over the start ramp and the master over the crossfade', () => {
    const current = createMixerState()
    const target = sceneWith([rain], 0.6)
    const plan = planSceneTransition(current, target)
    expect(plan.phases).toBe(1)
    expect(plan.steps).toHaveLength(1)
    const step = plan.steps[0]!
    expect(step.action).toBe('start')
    expect(step.fromGain).toBe(0)
    expect(step.rampMs).toBeGreaterThanOrEqual(MIXER_LIMITS.minToggleRampMs)
    expect(step.rampMs).toBe(MIXER_LIMITS.startRampMs)
    expect(plan.master.rampMs).toBe(MIXER_LIMITS.crossfadeMs)
    expect(plan.master.toGain).toBeCloseTo(volumeToGain(0.6))
    expect(plan.totalMs).toBeGreaterThanOrEqual(MIXER_LIMITS.startRampMs)
  })

  it('never produces a ramp shorter than the 80 ms toggle minimum', () => {
    const current = { ...createMixerState(), masterVolume: 0.4, channels: [{ ...rain }] }
    const plan = planSceneTransition(current, sceneWith([rain]), { crossfadeMs: 1 })
    expect(plan.steps.every((s) => s.rampMs >= MIXER_LIMITS.minToggleRampMs)).toBe(true)
    expect(plan.master.rampMs).toBeGreaterThanOrEqual(MIXER_LIMITS.minToggleRampMs)
  })

  it('does not restart a channel the two scenes share and that did not change', () => {
    const current = { ...createMixerState(), masterVolume: 0.5, channels: [{ ...rain }] }
    const plan = planSceneTransition(current, sceneWith([{ ...rain }]))
    expect(plan.steps).toHaveLength(0)
    expect(isNoopTransition(plan)).toBe(true)
  })

  it('ramps a shared channel whose volume moved instead of restarting it', () => {
    const current = { ...createMixerState(), masterVolume: 0.5, channels: [{ ...rain }] }
    const plan = planSceneTransition(current, sceneWith([{ ...rain, volume: 0.8 }]))
    expect(plan.steps).toHaveLength(1)
    expect(plan.steps[0]!.action).toBe('ramp')
    expect(plan.steps[0]!.toGain).toBeGreaterThan(plan.steps[0]!.fromGain)
  })

  it('fades a removed channel out over the crossfade', () => {
    const current = {
      ...createMixerState(),
      masterVolume: 0.5,
      channels: [{ ...rain }, { ...cafe }],
    }
    const plan = planSceneTransition(current, sceneWith([rain]))
    const stop = plan.steps.find((s) => s.sound === 'cafe_ambience')
    expect(stop?.action).toBe('stop')
    expect(stop?.toGain).toBe(0)
    expect(stop?.rampMs).toBe(MIXER_LIMITS.crossfadeMs)
  })

  it('scales every gain by the headroom so eight full channels cannot clip', () => {
    const channels = Array.from({ length: 8 }, (_, i) => ({
      sound: `sound_${i}`,
      volume: 1,
      on: true,
      seed: i + 1,
    }))
    const target = sceneWith(channels, MIXER_LIMITS.masterGainCap)
    const plan = planSceneTransition(createMixerState(), target, { isAvailable: () => true })
    const expected = headroomScale(mixerFromScene(target))
    expect(plan.headroom).toBeCloseTo(expected)
    expect(plan.headroom).toBeLessThan(1)
    // The invariant the mixer keeps is on the master: channels sum times the
    // master gain stays at or below 1, so the master's own gain is part of the
    // check (a scene at master 0.64 legitimately sums to 1.5625 of headroom-
    // scaled channel gain without clipping).
    const summed = plan.steps.reduce((sum, s) => sum + s.toGain, 0)
    const master = volumeToGain(target.mixer.masterVolume)
    expect(summed * master).toBeLessThanOrEqual(1 + 1e-9)
  })

  it('isolates a channel whose generator is unavailable', () => {
    const target = sceneWith([rain, cafe])
    const plan = planSceneTransition(createMixerState(), target, {
      isAvailable: (sound) => sound !== 'cafe_ambience',
    })
    expect(plan.unavailable).toEqual([{ sound: 'cafe_ambience', reason: 'generator-error' }])
    expect(plan.steps.map((s) => s.sound)).toEqual(['rain_ambience'])
    const state = applySceneTransition(createMixerState(), target, plan)
    expect(state.channels.map((c) => c.sound)).toEqual(['rain_ambience'])
  })

  it('splits a switch into two phases when both sets together exceed the channel cap', () => {
    const eight = Array.from({ length: 8 }, (_, i) => ({
      sound: `old_${i}`,
      volume: 0.3,
      on: true,
      seed: i + 1,
    }))
    const four = Array.from({ length: 4 }, (_, i) => ({
      sound: `new_${i}`,
      volume: 0.3,
      on: true,
      seed: i + 1,
    }))
    const current = { ...createMixerState(), masterVolume: 0.5, channels: eight }
    const plan = planSceneTransition(current, sceneWith(four))
    expect(plan.phases).toBe(2)
    const stops = plan.steps.filter((s) => s.action === 'stop')
    const starts = plan.steps.filter((s) => s.action === 'start')
    expect(stops).toHaveLength(8)
    expect(starts).toHaveLength(4)
    expect(plan.steps.slice(0, 8).every((s) => s.action === 'stop')).toBe(true)
    expect(plan.totalMs).toBeGreaterThanOrEqual(MIXER_LIMITS.startRampMs)
  })

  it('ignores channels that the target scene switched off', () => {
    const plan = planSceneTransition(createMixerState(), sceneWith([{ ...rain, on: false }]))
    expect(plan.steps).toHaveLength(0)
  })

  it('re-seeds by default and keeps the stored seed when asked', () => {
    const target = sceneWith([{ sound: 'rain_ambience', volume: 0.4, on: true }])
    const reseeded = planSceneTransition(createMixerState(), target, { randomSeed: () => 0.5 })
    // Seeds are floor(random * 0xffffffff), so 0.5 lands on 2147483647, the top
    // of the int32 range the generators take, not 2^31.
    expect(reseeded.steps[0]!.seed).toBe(2147483647)
    const kept = planSceneTransition(createMixerState(), target, { keepSeeds: true })
    expect(kept.steps[0]!.seed).toBeUndefined()
  })

  it('applies the scene master and ducking switch to the resulting state', () => {
    const target = sceneWith([rain], 0.7)
    const { state } = switchScene(createMixerState(), target)
    expect(state.masterVolume).toBe(0.7)
    expect(state.duckingEnabled).toBe(true)
    expect(state.channels).toHaveLength(1)
    expect(state.channels[0]!.seed).toBeTypeOf('number')
  })
})
