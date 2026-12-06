/**
 * `audio.autoplay-cards` decides whether the commute studio speaks a card by itself (#3871).
 *
 * The setting existed and nothing read it, so the control was a switch that changed nothing. These
 * cases flip the stored value and assert what the studio is allowed to speak.
 */
import { describe, expect, it } from 'vitest'
import { shouldSpeak } from '../src/lib/card-audio-policy'

describe('card audio follows the stored setting', () => {
  it('speaks nothing when the setting is never, which is the default', () => {
    expect(shouldSpeak('front', 'never')).toBe(false)
    expect(shouldSpeak('back', 'never')).toBe(false)
  })

  it('speaks the front only when the setting is front', () => {
    expect(shouldSpeak('front', 'front')).toBe(true)
    expect(shouldSpeak('back', 'front')).toBe(false)
  })

  it('speaks both parts when the setting is both', () => {
    expect(shouldSpeak('front', 'both')).toBe(true)
    expect(shouldSpeak('back', 'both')).toBe(true)
  })

  it('speaks nothing when the stored value is missing or unknown', () => {
    expect(shouldSpeak('front', undefined)).toBe(false)
    expect(shouldSpeak('back', 'sometimes')).toBe(false)
    expect(shouldSpeak('front', 3)).toBe(false)
  })
})
