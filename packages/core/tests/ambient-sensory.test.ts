import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SENSORY_PREFS,
  DEFAULT_VOLUME,
  MAX_FLASHES_PER_SECOND,
  MAX_START_VOLUME,
  brightnessScope,
  clampSceneSensory,
  resetSensory,
  sensoryScope,
  startVolume,
} from '../src/ambient/sensory'
import type { SceneSensoryRequest } from '../src/ambient/sensory'

const request: SceneSensoryRequest = {
  volume: 0.9,
  motion: true,
  parallax: true,
  flashesPerSecond: 8,
}

describe('sensory safety settings (AMB-702)', () => {
  it('clamps a shared scene to the user limits and notes each clamp', () => {
    const out = clampSceneSensory(request, DEFAULT_SENSORY_PREFS, false)
    expect(out.volume).toBe(MAX_START_VOLUME)
    expect(out.parallax).toBe(false)
    expect(out.flashesPerSecond).toBe(MAX_FLASHES_PER_SECOND)
    expect(out.clamps).toContain('ambient.sensory.volume-clamped')
    expect(out.clamps).toContain('ambient.sensory.parallax-off')
    expect(out.clamps).toContain('ambient.sensory.flash-clamped')
  })

  it('allows parallax only when the user turned it on and motion is allowed', () => {
    const on = clampSceneSensory(request, { ...DEFAULT_SENSORY_PREFS, parallax: true }, false)
    expect(on.parallax).toBe(true)
    const reduced = clampSceneSensory(request, { ...DEFAULT_SENSORY_PREFS, parallax: true }, true)
    expect(reduced.parallax).toBe(false)
  })

  it('turns motion off under reduced motion and when the user disabled it', () => {
    expect(clampSceneSensory(request, DEFAULT_SENSORY_PREFS, true).motion).toBe(false)
    expect(
      clampSceneSensory(request, { ...DEFAULT_SENSORY_PREFS, motion: false }, false).motion,
    ).toBe(false)
    expect(
      clampSceneSensory({ ...request, motion: false }, DEFAULT_SENSORY_PREFS, false).clamps,
    ).not.toContain('ambient.sensory.motion-off')
  })

  it('never starts above the ceiling and never without a gesture', () => {
    expect(DEFAULT_VOLUME).toBe(0.5)
    expect(MAX_START_VOLUME).toBe(0.7)
    expect(startVolume(DEFAULT_SENSORY_PREFS, false)).toBe(0)
    expect(startVolume(DEFAULT_SENSORY_PREFS, true)).toBe(DEFAULT_VOLUME)
    expect(startVolume({ ...DEFAULT_SENSORY_PREFS, volumeCap: 0.4 }, true)).toBe(0.4)
  })

  it('keeps settings per device and dims inside the app only', () => {
    expect(sensoryScope()).toBe('device')
    expect(brightnessScope()).toEqual({ layer: 'in-app', system: false })
  })

  it('resets everything in one confirmed action', () => {
    expect(resetSensory(false)).toEqual({ prefs: null, needsConfirm: true })
    const reset = resetSensory(true)
    expect(reset.needsConfirm).toBe(false)
    expect(reset.prefs).toEqual(DEFAULT_SENSORY_PREFS)
  })
})
