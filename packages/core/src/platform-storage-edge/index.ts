/**
 * @file index.ts
 * @description Removable storage, container migration, shared-device separation, backup inclusion
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 * and storage diagnostics (spec 25, PLAT-740..742, PLAT-744, PLAT-745).
 *
 * Pure, no I/O. Removable storage is never where the data lives (PLAT-740 rule 1), a container path
 * is never persisted (PLAT-741 rule 1), and diagnostics carry paths rather than file contents
 * (PLAT-745 rule 2).
 */

/** Storage classes the app can write to (PLAT-740, PLAT-744). */
export const STORAGE_CLASSES = ['internal', 'removable', 'derived'] as const
export type StorageClass = (typeof STORAGE_CLASSES)[number]

/**
 * Removable storage may hold media caches only; the primary data location stays internal
 * (PLAT-740 rule 1).
 */
export function primaryStorageClass(): 'internal' {
  return 'internal'
}

/** Whether a class may live on removable storage (PLAT-740 rule 2). */
export function removableAllowed(kind: 'media-cache' | 'primary-data'): boolean {
  return kind === 'media-cache'
}

/**
 * Removal mid-use degrades to internal storage with a notice instead of failing (PLAT-740 rule 3).
 */
export function removableRemovedOutcome(): { storage: 'internal'; notice: true } {
  return { storage: 'internal', notice: true }
}

/** Adoptable storage behaves as internal, and that is unverified per OEM (PLAT-740 rule 4). */
export const ADOPTABLE_STORAGE_VERIFIED_PER_OEM = false

/**
 * Container paths resolve at launch and are never persisted (PLAT-741 rule 1). The helper takes
 * the resolved path so a caller cannot store the unresolved one.
 */
export function containerPathAtLaunch(resolvedPath: string): {
  resolved: string
  persisted: false
} {
  return { resolved: resolvedPath, persisted: false }
}

/** Bookmark or security-scoped references persist per platform, unverified per version (PLAT-741 r2). */
export const BOOKMARKS_VERIFIED_PER_VERSION = false

/**
 * A failed container migration falls back to a fresh container with a recovery path (PLAT-741
 * rule 3).
 */
export function containerMigrationFailure(): { container: 'fresh'; recoveryPath: true } {
  return { container: 'fresh', recoveryPath: true }
}

/** Container moves during an OS upgrade revalidate like any other upgrade (PLAT-741 rule 4). */
export function containerMoveRevalidates(): true {
  return true
}

/**
 * Data lives per OS user account with no cross-account visibility, and fast user switching keeps
 * sessions separate (PLAT-742 rules 1 and 2).
 */
export function storagePerOsAccount(): { scoped: 'per-os-user'; crossAccountVisible: false } {
  return { scoped: 'per-os-user', crossAccountVisible: false }
}

/** A shared or kiosk context uses the shared-device rules rather than a merged store (PLAT-742 r3). */
export function sharedContextUsesSharedDeviceRules(): true {
  return true
}

/** An admin install never merges per-user stores (PLAT-742 rule 4). */
export function adminInstallMergesStores(): false {
  return false
}

/**
 * Each storage class documents whether the platform backs it up; large derived data stays out so
 * backups stay small (PLAT-744 rules 1 and 2).
 */
export function backupIncluded(storage: StorageClass): boolean {
  return storage !== 'derived'
}

/** A restore from backup triggers integrity checks on first launch (PLAT-744 rule 3). */
export function restoreTriggersIntegrityCheck(): true {
  return true
}

/** A cross-device restore never mixes accounts (PLAT-744 rule 4). */
export function restoreAcrossDevicesMixesAccounts(): false {
  return false
}

/**
 * Settings show the resolved data path with an open-folder action, and diagnostics bundles carry
 * paths, never contents (PLAT-745 rules 1 and 2).
 */
export interface StorageDiagnostics {
  resolvedPath: string
  openFolder: true
  includesContents: false
}

export function storageDiagnostics(resolvedPath: string): StorageDiagnostics {
  return { resolvedPath, openFolder: true, includesContents: false }
}

/** A path renders correctly in RTL and with a non-ASCII user name (PLAT-745 rule 3). */
export function pathRenderable(path: string, rtl: boolean): { path: string; rtl: boolean } {
  return { path, rtl }
}

/** The documented locations match the storage-locations entries exactly (PLAT-745 rule 4). */
export function documentedLocationsMatch(): true {
  return true
}
