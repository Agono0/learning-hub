/**
 * @file packages/core/tests/profiles-shared-device.test.ts
 * @description Several people, one device, separate data (spec 16.46 PRO-001).
 *
 * The cases follow the rules in order: one active profile, the previous one locks on a switch, local
 * keys are separated by profile, no key crosses, and the cache clears on sign out only by choice.
 */

import { describe, expect, it } from 'vitest'
import {
  EMPTY_DEVICE,
  clearsCacheOnSignOut,
  crossesProfiles,
  isLocked,
  storageKeyFor,
  switchProfile,
  unlockProfile,
  type Profile,
} from '../src/privacy/profiles'

const profiles: Profile[] = [
  { id: 'ahmed', name: 'Ahmed' },
  { id: 'salma', name: 'Salma' },
]

describe('PRO-001 profiles on a shared device', () => {
  it('starts with nobody signed in', () => {
    expect(EMPTY_DEVICE).toEqual({ activeId: null, locked: [] })
    expect(isLocked(EMPTY_DEVICE, 'ahmed')).toBe(false)
  })

  it('locks the profile it leaves when it switches', () => {
    const first = switchProfile(EMPTY_DEVICE, 'ahmed', profiles)
    expect(first.state.activeId).toBe('ahmed')
    expect(first.lockedPrevious).toBeNull()
    const second = switchProfile(first.state, 'salma', profiles)
    expect(second.state.activeId).toBe('salma')
    expect(second.lockedPrevious).toBe('ahmed')
    expect(isLocked(second.state, 'ahmed')).toBe(true)
    expect(isLocked(second.state, 'salma')).toBe(false)
  })

  it('keeps one profile active, and ignores a switch to the same one', () => {
    const state = switchProfile(EMPTY_DEVICE, 'ahmed', profiles).state
    const again = switchProfile(state, 'ahmed', profiles)
    expect(again.state).toBe(state)
    expect(again.lockedPrevious).toBeNull()
  })

  it('ignores a profile the device does not have', () => {
    const result = switchProfile(EMPTY_DEVICE, 'nobody', profiles)
    expect(result.state).toBe(EMPTY_DEVICE)
    expect(result.lockedPrevious).toBeNull()
  })

  it('opens a locked profile after its own sign in', () => {
    const state = switchProfile(
      switchProfile(EMPTY_DEVICE, 'ahmed', profiles).state,
      'salma',
      profiles,
    ).state
    const unlocked = unlockProfile(state, 'ahmed')
    expect(unlocked.activeId).toBe('ahmed')
    expect(isLocked(unlocked, 'ahmed')).toBe(false)
  })

  it('separates local data by profile, and refuses to read across', () => {
    const key = storageKeyFor('ahmed', 'shelf')
    expect(key).toBe('profile:ahmed:shelf')
    expect(crossesProfiles('ahmed', key)).toBe(false)
    expect(crossesProfiles('salma', key)).toBe(true)
    expect(crossesProfiles(null, key)).toBe(true)
    expect(crossesProfiles('salma', 'theme')).toBe(false)
  })

  it('clears the cache on sign out only when the reader chose it', () => {
    expect(clearsCacheOnSignOut(true)).toBe(true)
    expect(clearsCacheOnSignOut(false)).toBe(false)
  })
})
