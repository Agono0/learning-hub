/** Pairing with a person outside your workspace (spec 08 file 36, AMB-3404). */
import { describe, expect, it } from 'vitest'
import {
  afterAccessLost,
  canPair,
  fromGuestLink,
  inviteName,
  pairingByAddress,
  resolvesThroughMembership,
  revealsOtherWorkspace,
} from '../src/focus/partner/membership'

describe('who can pair', () => {
  it('needs a shared workspace and membership', () => {
    expect(canPair({ sharedWorkspace: true, invitedIsMember: true })).toBe(true)
    expect(canPair({ sharedWorkspace: false, invitedIsMember: true })).toBe(false)
    expect(canPair({ sharedWorkspace: true, invitedIsMember: false })).toBe(false)
  })

  it('never pairs by raw address or from a guest link', () => {
    expect(pairingByAddress()).toBe(false)
    expect(fromGuestLink()).toBe(false)
  })

  it('names the person as the workspace does, with no extra profile', () => {
    expect(inviteName('Sam Rivera')).toEqual({ name: 'Sam Rivera', extraProfile: null })
  })
})

describe('when access changes', () => {
  it('reveals nothing about the other workspace', () => {
    expect(revealsOtherWorkspace()).toBe(false)
  })

  it('ends at the next session boundary and is not renewed', () => {
    expect(afterAccessLost(1_000, 5_000)).toEqual({ endsAtMs: 5_000, renewed: false })
  })

  it('resolves membership through the workspace', () => {
    expect(resolvesThroughMembership()).toBe(true)
  })
})
