/** Headphone and speaker profiles (AMB-2402). */
import { describe, expect, it } from 'vitest'
import { MASTER_GAIN_CAP } from '../src/audio/volume-safety/ceiling'
import {
  SPEAKER_START_DB_LOWER,
  initialProfiles,
  onOutputChange,
  sameForBoth,
  syncsProfiles,
  unknownOutput,
} from '../src/audio/volume-safety/profiles'

describe('AMB-2402 output profiles', () => {
  it('starts the speaker profile six decibels lower', () => {
    const profiles = initialProfiles(0.7)
    expect(profiles.headphones).toBe(MASTER_GAIN_CAP)
    expect(profiles.speakers).toBeLessThan(profiles.headphones)
    expect(20 * Math.log10(profiles.headphones / profiles.speakers)).toBeCloseTo(
      SPEAKER_START_DB_LOWER,
    )
  })

  it('applies the matching profile with the scene ramp', () => {
    const profiles = { headphones: 0.6, speakers: 0.3 }
    expect(onOutputChange(profiles, 'headphones')).toEqual({ gain: 0.6, rampMs: 400 })
    expect(onOutputChange(profiles, 'speakers')).toEqual({ gain: 0.3, rampMs: 400 })
  })

  it('uses the lower profile when the device will not say', () => {
    expect(unknownOutput({ headphones: 0.6, speakers: 0.3 })).toEqual({
      gain: 0.3,
      profile: 'lower',
    })
  })

  it('keeps both profiles under the ceiling', () => {
    expect(initialProfiles(1).headphones).toBeLessThanOrEqual(MASTER_GAIN_CAP)
  })

  it('allows the same value on both and never syncs', () => {
    expect(sameForBoth(0.4)).toEqual({ headphones: 0.4, speakers: 0.4 })
    expect(syncsProfiles()).toBe(false)
  })
})
