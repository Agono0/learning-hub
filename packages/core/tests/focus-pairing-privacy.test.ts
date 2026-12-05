/** What each person keeps private (spec 08 file 36, AMB-3401). */
import { describe, expect, it } from 'vitest'
import {
  NEVER_SHARED,
  NEVER_SHARED_LOCATION,
  PAIRING_PAYLOAD_FIELDS,
  directoryOfPairings,
  otherCanReadRecord,
  payload,
  thirdPersonSees,
  visibleToOther,
} from '../src/focus/partner/privacy'

describe('the payload', () => {
  it('carries running, ended and the planned end, and nothing else', () => {
    const sent = payload({ running: true, ended: false, plannedEndMs: 1000 })
    expect(Object.keys(sent).sort()).toEqual([...PAIRING_PAYLOAD_FIELDS].sort())
  })

  it('never carries scene, sound, volume, breaks, notes, subject or presence', () => {
    for (const field of [
      'sceneId',
      'soundId',
      'volumePct',
      'breakIntervalMin',
      'notes',
      'reflections',
      'subject',
      'paused',
    ]) {
      expect(NEVER_SHARED).toContain(field)
      expect(payload({ running: true, ended: false, plannedEndMs: 1 })).not.toHaveProperty(field)
    }
  })

  it('never carries a time zone, local time or device', () => {
    for (const field of NEVER_SHARED_LOCATION) {
      expect(payload({ running: true, ended: false, plannedEndMs: 1 })).not.toHaveProperty(field)
    }
  })
})

describe('what the other person sees', () => {
  it('sees running or ended only', () => {
    expect(visibleToOther({ running: true, ended: false })).toBe('running')
    expect(visibleToOther({ running: false, ended: true })).toBe('ended')
  })

  it('cannot read a record, and a third person sees nothing', () => {
    expect(otherCanReadRecord()).toBe(false)
    expect(thirdPersonSees()).toBeNull()
    expect(directoryOfPairings()).toBe(false)
  })
})
