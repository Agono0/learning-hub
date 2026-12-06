/**
 * `audio.playback-speed` (spec 13, settings > audio and playback).
 *
 * The row was stored and read by nothing, and its floor of 1 made the commute studio's own 0.85
 * button an invalid value, so the two could not be made one choice. The floor is 0.5 now and the
 * studio, the review page and the voice tutor all speak at this speed.
 */
import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY, loadSetting } from '@learning-hub/core'

const def = SETTINGS_REGISTRY.get('audio.playback-speed')!

describe('audio.playback-speed', () => {
  it('is a number row in the study section', () => {
    expect(def.type).toBe('number')
    expect(def.section).toBe('study')
    expect(def.default).toBe(1)
  })

  it('accepts the commute studio speeds, including the slow one', () => {
    for (const rate of [0.85, 1, 1.25, 1.5, 2]) {
      expect(loadSetting(def, rate).value).toBe(rate)
    }
  })

  it('refuses a speed outside the range instead of storing it', () => {
    expect(loadSetting(def, 0.4).value).toBe(def.default)
    expect(loadSetting(def, 3).value).toBe(def.default)
    expect(loadSetting(def, 'fast').value).toBe(def.default)
  })
})
