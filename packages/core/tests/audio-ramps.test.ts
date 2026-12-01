/** Sudden change protection (AMB-2401). */
import { describe, expect, it } from 'vitest'
import {
  RAMP_SCENE_MS,
  RAMP_SLIDER_MS,
  RAMP_START_STOP_MS,
  chime,
  crossfade,
  fadeInStart,
  interrupt,
  muteMs,
  rampMs,
  sliderShows,
} from '../src/audio/volume-safety/ramps'

describe('AMB-2401 ramps', () => {
  it('uses the stated ramp lengths and never more than a second', () => {
    expect(rampMs('slider')).toBe(RAMP_SLIDER_MS)
    expect(rampMs('scene')).toBe(RAMP_SCENE_MS)
    expect(rampMs('start')).toBe(RAMP_START_STOP_MS)
    for (const kind of ['slider', 'scene', 'start', 'stop'] as const)
      expect(rampMs(kind)).toBeLessThanOrEqual(1000)
  })

  it('fades in from silence on every start', () => {
    expect(fadeInStart(0.7)).toEqual({ from: 0, to: 0.7, ms: RAMP_START_STOP_MS })
  })

  it('crossfades a pack change within 200 ms', () => {
    expect(crossfade()).toEqual({ overlapMs: 200, bothDirections: true })
  })

  it('obeys a mute inside a second', () => {
    expect(muteMs()).toBeLessThanOrEqual(1000)
  })

  it('restarts an interrupted ramp from the current gain', () => {
    expect(interrupt(0.35, 0.7)).toEqual({ from: 0.35, to: 0.7 })
  })

  it('shows the target on the slider and ducks for a chime', () => {
    expect(sliderShows()).toBe('target')
    expect(chime()).toBe('duck')
  })
})
