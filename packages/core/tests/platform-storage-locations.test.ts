import { describe, expect, it } from 'vitest'
import {
  SHARED_DEVICE_SIGNOUT_CLEARS,
  STORAGE_LOCATIONS,
  databaseOnExternalStorage,
  osBackupExcludes,
  quotaExceededAction,
  tokenStorageLocation,
  userAuthoredInCache,
  writesToInstallDir,
  xdgOverrideValid,
} from '../src/platform-storage-locations'

describe('locations per platform', () => {
  it('places data per platform conventions (PLAT-160..165)', () => {
    expect(STORAGE_LOCATIONS.android.database).toBe('app-private-internal')
    expect(STORAGE_LOCATIONS.ios.caches).toBe('caches-directory')
    expect(STORAGE_LOCATIONS.linux.database).toBe('$XDG_DATA_HOME')
    expect(STORAGE_LOCATIONS.linux.logs).toBe('$XDG_STATE_HOME')
    expect(STORAGE_LOCATIONS.macos.logs).toBe('~/Library/Logs/<app>')
    expect(STORAGE_LOCATIONS.web.database).toBe('indexeddb-per-origin')
    expect(Object.keys(STORAGE_LOCATIONS)).toHaveLength(6)
  })

  it('keeps databases private and caches free of user content (PLAT-160)', () => {
    expect(databaseOnExternalStorage()).toBe(false)
    expect(userAuthoredInCache()).toBe(false)
  })
})

describe('backups, secrets and install dirs', () => {
  it('excludes only derived data from OS backups (PLAT-161 rule 1)', () => {
    expect(osBackupExcludes('user-content')).toBe(false)
    expect(osBackupExcludes('derived-data')).toBe(true)
  })

  it('keeps tokens in the keychain and the install dir read-only (PLAT-161, PLAT-162)', () => {
    expect(tokenStorageLocation()).toBe('keychain')
    expect(writesToInstallDir()).toBe(false)
  })

  it('validates XDG overrides strictly (PLAT-164 rule 2)', () => {
    expect(xdgOverrideValid('/home/user/data')).toBe(true)
    expect(xdgOverrideValid('relative/path')).toBe(false)
  })
})

describe('web storage', () => {
  it('clears every store on shared-device sign-out (PLAT-165 rule 3)', () => {
    expect(SHARED_DEVICE_SIGNOUT_CLEARS).toEqual(['indexeddb', 'cache-storage', 'local-storage'])
  })

  it('pauses sync with a named error on quota exceeded (PLAT-165 rule 4)', () => {
    expect(quotaExceededAction()).toBe('pause-sync-named-error')
  })
})
