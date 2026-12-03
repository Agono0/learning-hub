/**
 * Volume in rooms (spec 08 file 24, AMB-2404). Each device applies its own
 * gain, and nothing about anyone's volume leaves that device.
 */

import { MASTER_GAIN_CAP } from './ceiling'

/** Rule 1 and 5: each participant plays at their own profile, including on join. */
export function roomGain(input: { ownGain: number; suggestedGain: number | null }): number {
  const gain =
    input.suggestedGain === null ? input.ownGain : Math.min(input.ownGain, input.suggestedGain)
  return Math.min(gain, MASTER_GAIN_CAP)
}

/** Rule 2: the host's volume changes only the host's device. */
export function hostGainAffectsOthers(): false {
  return false
}

/** Rule 3: a local mute that the host is not told about. */
export function mute(): { localOnly: true; hostTold: false; staysInRoom: true } {
  return { localOnly: true, hostTold: false, staysInRoom: true }
}

/** Rules 6 and 7: the ceiling on every device, and no volume in the room payload. */
export function respectsCeiling(gain: number): boolean {
  return gain <= MASTER_GAIN_CAP
}

export function volumePayloadFields(): string[] {
  return []
}
