/** Volume in rooms (AMB-2404). */
import { describe, expect, it } from 'vitest'
import { MASTER_GAIN_CAP } from '../src/audio/volume-safety/ceiling'
import {
  hostGainAffectsOthers,
  mute,
  respectsCeiling,
  roomGain,
  volumePayloadFields,
} from '../src/audio/volume-safety/room-volume'

describe('AMB-2404 room volume', () => {
  it('plays at the device own gain, or lower when the room suggests', () => {
    expect(roomGain({ ownGain: 0.6, suggestedGain: null })).toBe(0.6)
    expect(roomGain({ ownGain: 0.6, suggestedGain: 0.4 })).toBe(0.4)
    expect(roomGain({ ownGain: 0.3, suggestedGain: 0.4 })).toBe(0.3)
  })

  it('keeps every device under the ceiling', () => {
    expect(roomGain({ ownGain: 1, suggestedGain: null })).toBe(MASTER_GAIN_CAP)
    expect(respectsCeiling(MASTER_GAIN_CAP)).toBe(true)
    expect(respectsCeiling(MASTER_GAIN_CAP + 0.01)).toBe(false)
  })

  it('never lets the host set anyone else volume', () => {
    expect(hostGainAffectsOthers()).toBe(false)
  })

  it('mutes locally and tells the host nothing', () => {
    expect(mute()).toEqual({ localOnly: true, hostTold: false, staysInRoom: true })
  })

  it('sends no volume in the room payload', () => {
    expect(volumePayloadFields()).toEqual([])
  })
})
