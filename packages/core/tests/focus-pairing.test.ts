/** A pairing for two people (spec 08 file 36, AMB-3400). */
import { describe, expect, it } from 'vitest'
import {
  MAX_PAIRING_PEOPLE,
  addMember,
  confirm,
  createsRoomOrChannel,
  createsSharedRecord,
  endPairing,
  invite,
  leave,
  startsWhenBothConfirmed,
} from '../src/focus/partner/pairing'

const make = () => {
  const created = invite('p1', 'me', 'you')
  if ('refused' in created) throw new Error(created.refused)
  return created
}

describe('creating a pairing', () => {
  it('holds two people and shares running, ended and the planned end', () => {
    const pairing = make()
    expect(MAX_PAIRING_PEOPLE).toBe(2)
    expect(pairing.members).toEqual(['me', 'you'])
    expect(Object.keys(pairing.state).sort()).toEqual(['ended', 'plannedEndMs', 'running'])
  })

  it('refuses a third person with the reason', () => {
    const refused = addMember(make(), 'someone-else')
    expect('refused' in refused && refused.refused).toMatch(/at most 2 people/)
  })

  it('starts only when both have confirmed on their own device', () => {
    let pairing = confirm(make(), 'me')
    expect(startsWhenBothConfirmed(pairing)).toBe(false)
    pairing = confirm(pairing, 'you')
    expect(startsWhenBothConfirmed(pairing)).toBe(true)
  })

  it('ignores a confirmation from someone who is not in it', () => {
    expect(confirm(make(), 'stranger').confirmed).toEqual([])
  })
})

describe('ending it', () => {
  it('ends for both and tells the other person once', () => {
    expect(endPairing()).toEqual({ running: false, ended: true, notice: 'The pairing ended.' })
  })

  it('creates no room, no channel and no shared record', () => {
    expect(createsRoomOrChannel()).toBe(false)
    expect(createsSharedRecord()).toBe(false)
  })

  it('leaves in one action with no confirmation', () => {
    expect(leave()).toEqual({ left: true, confirmationAsked: false })
  })
})
