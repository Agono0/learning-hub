import { describe, expect, it } from 'vitest'
import {
  ADOPTABLE_STORAGE_VERIFIED_PER_OEM,
  BOOKMARKS_VERIFIED_PER_VERSION,
  STORAGE_CLASSES,
  adminInstallMergesStores,
  backupIncluded,
  containerMigrationFailure,
  containerMoveRevalidates,
  containerPathAtLaunch,
  documentedLocationsMatch,
  pathRenderable,
  primaryStorageClass,
  removableAllowed,
  removableRemovedOutcome,
  restoreAcrossDevicesMixesAccounts,
  restoreTriggersIntegrityCheck,
  sharedContextUsesSharedDeviceRules,
  storageDiagnostics,
  storagePerOsAccount,
} from '../src/platform-storage-edge'

describe('Removable storage (PLAT-740)', () => {
  it('never becomes the primary data location (rule 1)', () => {
    expect(primaryStorageClass()).toBe('internal')
    expect(STORAGE_CLASSES).toEqual(['internal', 'removable', 'derived'])
  })

  it('may hold media caches only (rule 2)', () => {
    expect(removableAllowed('media-cache')).toBe(true)
    expect(removableAllowed('primary-data')).toBe(false)
  })

  it('degrades to internal storage with a notice when removed mid-use (rule 3)', () => {
    expect(removableRemovedOutcome()).toEqual({ storage: 'internal', notice: true })
  })

  it('treats adoptable storage as internal, unverified per OEM (rule 4)', () => {
    expect(ADOPTABLE_STORAGE_VERIFIED_PER_OEM).toBe(false)
  })
})

describe('Sandbox container migration (PLAT-741)', () => {
  it('resolves container paths at launch and never persists them (rule 1)', () => {
    expect(containerPathAtLaunch('/container/data')).toEqual({
      resolved: '/container/data',
      persisted: false,
    })
  })

  it('keeps bookmark persistence unverified per version (rule 2)', () => {
    expect(BOOKMARKS_VERIFIED_PER_VERSION).toBe(false)
  })

  it('falls back to a fresh container with a recovery path (rule 3)', () => {
    expect(containerMigrationFailure()).toEqual({ container: 'fresh', recoveryPath: true })
  })

  it('revalidates a container move during an OS upgrade (rule 4)', () => {
    expect(containerMoveRevalidates()).toBe(true)
  })
})

describe('Shared device storage separation (PLAT-742)', () => {
  it('scopes data per OS user with no cross-account visibility (rules 1 and 2)', () => {
    expect(storagePerOsAccount()).toEqual({ scoped: 'per-os-user', crossAccountVisible: false })
  })

  it('keeps kiosk contexts on the shared-device rules and never merges stores (rules 3, 4)', () => {
    expect(sharedContextUsesSharedDeviceRules()).toBe(true)
    expect(adminInstallMergesStores()).toBe(false)
  })
})

describe('Backup inclusion (PLAT-744)', () => {
  it('backs up user data and leaves large derived data out (rules 1 and 2)', () => {
    expect(backupIncluded('internal')).toBe(true)
    expect(backupIncluded('derived')).toBe(false)
  })

  it('checks integrity after a restore and never mixes accounts (rules 3 and 4)', () => {
    expect(restoreTriggersIntegrityCheck()).toBe(true)
    expect(restoreAcrossDevicesMixesAccounts()).toBe(false)
  })
})

describe('Storage diagnostics (PLAT-745)', () => {
  it('shows the resolved path with an open action and no contents (rules 1 and 2)', () => {
    expect(storageDiagnostics('/data/lh')).toEqual({
      resolvedPath: '/data/lh',
      openFolder: true,
      includesContents: false,
    })
  })

  it('renders a path in RTL and with non-ASCII user names (rule 3)', () => {
    expect(pathRenderable('/home/مستخدم/بيانات', true)).toEqual({
      path: '/home/مستخدم/بيانات',
      rtl: true,
    })
  })

  it('matches the documented locations exactly (rule 4)', () => {
    expect(documentedLocationsMatch()).toBe(true)
  })
})
