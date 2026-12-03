/** Habits that share a device (spec 08 file 33, AMB-404). */
import { describe, expect, it } from 'vitest'
import {
  attachmentsFor,
  foreignHabitNamesVisible,
  habitCountVisible,
  signOut,
  startScreenReadsHabitStore,
  startScreenSettings,
} from '../src/focus/habit-link/shared-device'

describe('accounts and devices', () => {
  it('stores attachments per account and shows none signed out', () => {
    expect(attachmentsFor('acct-1')).toEqual({ accountId: 'acct-1', visible: true })
    expect(attachmentsFor(null)).toEqual({ accountId: null, visible: false })
  })

  it('shows nothing on a shared device until sign in, then defaults only when signed out', () => {
    expect(startScreenSettings({ sharedDevice: true, signedIn: false })).toEqual({
      attachments: false,
      defaultsOnly: true,
    })
    expect(startScreenSettings({ sharedDevice: true, signedIn: true })).toEqual({
      attachments: true,
      defaultsOnly: false,
    })
    expect(startScreenSettings({ sharedDevice: false, signedIn: true }).attachments).toBe(true)
  })

  it('never shows another account names or counts', () => {
    expect(foreignHabitNamesVisible()).toBe(false)
    expect(habitCountVisible()).toBe(false)
  })

  it('clears the local cache on sign out from a shared device', () => {
    expect(signOut({ sharedDevice: true })).toEqual({ cleared: true })
    expect(signOut({ sharedDevice: false })).toEqual({ cleared: false })
  })

  it('reads no habit store before sign in on a shared device', () => {
    expect(startScreenReadsHabitStore({ sharedDevice: true, signedIn: false })).toBe(false)
    expect(startScreenReadsHabitStore({ sharedDevice: true, signedIn: true })).toBe(true)
  })
})
