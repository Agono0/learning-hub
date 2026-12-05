/** Pairing and a shared device (spec 08 file 36, AMB-3406). */
import { describe, expect, it } from 'vitest'
import {
  canStartOrAccept,
  inviteNotificationOnSharedDevice,
  pairingVisible,
  panelOnSharedDevice,
  showsOtherName,
  signOut,
  startScreenReadsPairing,
} from '../src/focus/partner/shared-device'

describe('before sign in', () => {
  it('shows nothing and starts nothing on a shared device', () => {
    expect(pairingVisible({ sharedDevice: true, signedIn: false })).toBe(false)
    expect(canStartOrAccept({ sharedDevice: true, signedIn: false })).toBe(false)
    expect(pairingVisible({ sharedDevice: true, signedIn: true })).toBe(true)
  })

  it('reads no pairing state on the start screen', () => {
    expect(startScreenReadsPairing({ sharedDevice: true, signedIn: false })).toBe(false)
    expect(startScreenReadsPairing({ sharedDevice: true, signedIn: true })).toBe(true)
  })
})

describe('what a shared device never shows', () => {
  it('shows no name on a shared display or in public space mode', () => {
    expect(showsOtherName({ sharedDisplay: true, publicSpaceMode: false })).toBe(false)
    expect(showsOtherName({ sharedDisplay: false, publicSpaceMode: true })).toBe(false)
    expect(showsOtherName({ sharedDisplay: false, publicSpaceMode: false })).toBe(true)
  })

  it('shows only the state in a panel', () => {
    expect(panelOnSharedDevice('running')).toEqual({ state: 'running', name: null })
  })

  it('sends no invite as a notification', () => {
    expect(inviteNotificationOnSharedDevice()).toBe(false)
  })
})

describe('signing out', () => {
  it('ends a running pairing and leaves no state behind', () => {
    expect(signOut({ sharedDevice: true, pairingRunning: true })).toEqual({
      ended: true,
      stateLeft: false,
    })
    expect(signOut({ sharedDevice: false, pairingRunning: true })).toEqual({
      ended: false,
      stateLeft: false,
    })
  })
})
