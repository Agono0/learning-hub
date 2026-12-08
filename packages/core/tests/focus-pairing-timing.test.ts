/** Starting together and starting late (spec 08 file 36, AMB-3402). */
import { describe, expect, it } from 'vitest'
import {
  INVITE_EXPIRY_MINUTES,
  PAIRING_COUNTDOWN_SECONDS,
  endedEarlier,
  inviteExpired,
  lateJoinerStart,
  lengthAfterPairing,
  ownCountdownLands,
  sharedEndMs,
  sharedStartMs,
} from '../src/focus/partner/timing'

describe('the shared second', () => {
  it('counts three seconds from ready', () => {
    expect(PAIRING_COUNTDOWN_SECONDS).toBe(3)
    expect(sharedStartMs(1_000)).toBe(4_000)
  })

  it('lands a person own countdown on the shared second', () => {
    expect(ownCountdownLands(10_000, 5)).toEqual({ startAtMs: 10_000, countdownStartsAtMs: 5_000 })
  })
})

describe('late joins and early ends', () => {
  it('starts a late joiner at their own moment', () => {
    expect(lateJoinerStart(1_000, 5_000)).toBe(5_000)
    expect(lateJoinerStart(1_000, 500)).toBe(1_000)
  })

  it('takes the shared end from the earlier starter', () => {
    expect(sharedEndMs([5_000, 9_000], 25)).toBe(5_000 + 25 * 60_000)
  })

  it('shows ended at the shared end and tells the other person once', () => {
    expect(endedEarlier(1_000, 2_000)).toBeNull()
    expect(endedEarlier(3_000, 2_000)).toEqual({ ended: true, toldOnce: true })
  })

  it('never changes anyone session length', () => {
    expect(lengthAfterPairing(45)).toBe(45)
  })

  it('expires an unconfirmed invite after ten minutes', () => {
    expect(INVITE_EXPIRY_MINUTES).toBe(10)
    expect(inviteExpired(0, 9 * 60_000)).toBe(false)
    expect(inviteExpired(0, 10 * 60_000)).toBe(true)
  })
})
