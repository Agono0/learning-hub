import { describe, expect, it } from 'vitest'
import {
  PROFILE_SCHEMA_VERSION,
  applyProfile,
  createProfile,
  defaultProfileFor,
  exportProfile,
  importProfile,
  renameProfile,
} from '../src/discover/profiles'

const values = { 'appearance.font-scale': 1.4, 'appearance.reduced-motion': 'on' }

describe('settings profiles', () => {
  it('creates a named profile and trims the name', () => {
    expect(createProfile('  Large print ', 'device-a', values).name).toBe('Large print')
    expect(() => createProfile('   ', 'device-a', values)).toThrow('profile_name_required')
  })

  it('applies a profile over the current values without mutating them', () => {
    const current = { 'appearance.font-scale': 1, 'language.locale': 'en' }
    const next = applyProfile(current, createProfile('big', 'device-a', values))
    expect(next['appearance.font-scale']).toBe(1.4)
    expect(next['language.locale']).toBe('en')
    expect(current['appearance.font-scale']).toBe(1)
  })

  it('round-trips through the export envelope', () => {
    const profile = createProfile('big', 'device-a', values)
    const back = importProfile(exportProfile(profile))
    expect(back).toEqual(profile)
    expect(JSON.parse(exportProfile(profile)).schemaVersion).toBe(PROFILE_SCHEMA_VERSION)
  })

  it('refuses an envelope from another schema version', () => {
    const payload = JSON.stringify({ schemaVersion: 99, name: 'big', deviceId: 'd', values })
    expect(() => importProfile(payload)).toThrow('profile_schema_mismatch')
  })

  it('refuses a nameless import and a non-object', () => {
    expect(() =>
      importProfile(JSON.stringify({ schemaVersion: PROFILE_SCHEMA_VERSION, name: '  ', values })),
    ).toThrow('profile_name_required')
    expect(() => importProfile('"text"')).toThrow('profile_invalid')
  })

  it('keeps names unique per device when renaming', () => {
    const profiles = [
      createProfile('a', 'device-a', values),
      createProfile('b', 'device-a', values),
    ]
    expect(renameProfile(profiles, 'a', 'c').map((p) => p.name)).toEqual(['c', 'b'])
    expect(() => renameProfile(profiles, 'a', 'b')).toThrow('profile_name_taken')
  })

  it('picks the default profile for a device, else the first on it', () => {
    const profiles = [
      createProfile('big', 'device-a', values),
      createProfile('default', 'device-b', values),
      createProfile('small', 'device-a', values),
    ]
    expect(defaultProfileFor(profiles, 'device-b')?.name).toBe('default')
    expect(defaultProfileFor(profiles, 'device-a')?.name).toBe('big')
    expect(defaultProfileFor(profiles, 'device-c')).toBeUndefined()
/**
 * @file packages/core/tests/profiles.test.ts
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
