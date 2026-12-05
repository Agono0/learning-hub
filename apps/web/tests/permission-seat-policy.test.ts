/** Seats and one account per person (spec 11.39, PRM-435). */
import { describe, expect, it } from 'vitest'
import { checkInviteSeat, twoDeviceSignal } from '@learning-hub/core/permissions/seat-policy'

describe('invite seat rules', () => {
  it('refuses an invite to a shared seat at invite time (PRM-435 rule 3)', () => {
    expect(checkInviteSeat({ inviteeAccountCount: 1, seatIsShared: true })).toEqual({
      ok: false,
      error: 'shared_seat',
    })
  })

  it('refuses a person who holds more than one account (PRM-435 rule 1)', () => {
    expect(checkInviteSeat({ inviteeAccountCount: 2, seatIsShared: false })).toEqual({
      ok: false,
      error: 'one_account_per_person',
    })
  })

  it('accepts one account on its own seat', () => {
    expect(checkInviteSeat({ inviteeAccountCount: 1, seatIsShared: false })).toEqual({ ok: true })
  })
})

describe('two device signal', () => {
  it('notifies the owner and never blocks (PRM-435 rule 2)', () => {
    expect(twoDeviceSignal(2)).toEqual({ action: 'notify_owner' })
    expect(twoDeviceSignal(1)).toEqual({ action: 'none' })
  })
})
