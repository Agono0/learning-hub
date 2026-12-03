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
  })
})
