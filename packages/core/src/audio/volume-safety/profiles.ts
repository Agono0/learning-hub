/**
 * Headphone and speaker profiles (spec 08 file 24, AMB-2402). Two gains, a
 * lower speaker start, and the lower profile when the device will not say.
 */

import { MASTER_GAIN_CAP } from './ceiling'

export type OutputKind = 'headphones' | 'speakers'

/** Rule 2: the speaker profile starts this far below the headphone one. */
export const SPEAKER_START_DB_LOWER = 6

export interface OutputProfiles {
  headphones: number
  speakers: number
}

/** Rule 2 and rule 5: the speaker start is computed down from the headphone gain, inside the cap. */
export function initialProfiles(headphoneGain: number): OutputProfiles {
  const speakers = headphoneGain * Math.pow(10, -SPEAKER_START_DB_LOWER / 20)
  return {
    headphones: Math.min(headphoneGain, MASTER_GAIN_CAP),
    speakers: Math.min(speakers, MASTER_GAIN_CAP),
  }
}

/** Rules 1 and 3: the matching profile applies with the 400 ms scene ramp. */
export function onOutputChange(
  profiles: OutputProfiles,
  kind: OutputKind,
): { gain: number; rampMs: 400 } {
  return { gain: kind === 'headphones' ? profiles.headphones : profiles.speakers, rampMs: 400 }
}

/** Rule 4: an unknown type uses the lower of the two. */
export function unknownOutput(profiles: OutputProfiles): { gain: number; profile: 'lower' } {
  return { gain: Math.min(profiles.headphones, profiles.speakers), profile: 'lower' }
}

/** Rule 6: the same value on both is allowed and remembered. */
export function sameForBoth(gain: number): OutputProfiles {
  return { headphones: gain, speakers: gain }
}

/** Rule 7: per device, never synced. */
export function syncsProfiles(): false {
  return false
}
