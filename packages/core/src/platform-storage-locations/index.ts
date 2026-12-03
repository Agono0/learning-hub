/**
 * @file index.ts
 * @description Storage location rules (spec 25, PLAT-160..165).
 *
 * Pure, no I/O. Databases live in app-private storage, never on external storage
 * (PLAT-160 rule 1); nothing user-authored lives in cache (rule 4); secrets live in the
 * platform keychain only (PLAT-161 rule 5).
 */

export type StorageKind = 'database' | 'logs' | 'backups' | 'caches' | 'temp' | 'exports'
export type Platform = 'android' | 'ios' | 'windows' | 'macos' | 'linux' | 'web'

/** Where each kind belongs per platform (PLAT-160..165). */
export const STORAGE_LOCATIONS: Record<Platform, Record<StorageKind, string>> = {
  android: {
    database: 'app-private-internal',
    logs: 'internal-files/logs',
    backups: 'internal-backups-or-saf-picked',
    caches: 'system-cache-dir',
    temp: 'system-cache-dir',
    exports: 'document-picker',
  },
  ios: {
    database: 'app-container-application-support',
    logs: 'application-support/logs',
    backups: 'app-container',
    caches: 'caches-directory',
    temp: 'caches-directory',
    exports: 'files-app-document-picker',
  },
  windows: {
    database: 'per-user-app-data',
    logs: 'app-data/logs',
    backups: 'app-data/backups-or-user-picked',
    caches: 'app-data/cache',
    temp: 'system-temp-cleaned-on-exit',
    exports: 'save-dialog',
  },
  macos: {
    database: '~/Library/Application Support/<app>',
    logs: '~/Library/Logs/<app>',
    backups: '~/Library/Application Support/<app>',
    caches: '~/Library/Caches/<app>',
    temp: 'system-temp',
    exports: 'save-panel',
  },
  linux: {
    database: '$XDG_DATA_HOME',
    logs: '$XDG_STATE_HOME',
    backups: '$XDG_DATA_HOME/backups',
    caches: '$XDG_CACHE_HOME',
    temp: 'system-temp',
    exports: 'save-dialog',
  },
  web: {
    database: 'indexeddb-per-origin',
    logs: 'in-memory-ring',
    backups: 'download-export',
    caches: 'cache-storage-per-origin',
    temp: 'memory',
    exports: 'download',
  },
}

/** The database never lives on external storage (PLAT-160 rule 1). */
export function databaseOnExternalStorage(): false {
  return false
}

/** Nothing user-authored lives in cache; the OS may reclaim caches at any time (PLAT-160 rule 4). */
export function userAuthoredInCache(): false {
  return false
}

/** User content is never excluded from OS backups; only derived data is (PLAT-161 rule 1). */
export function osBackupExcludes(kind: 'user-content' | 'derived-data'): boolean {
  return kind === 'derived-data'
}

/** Secrets live in the keychain only; no tokens in plists or user defaults (PLAT-161 rule 5). */
export function tokenStorageLocation(): 'keychain' {
  return 'keychain'
}

/** The install directory is read-only at runtime (PLAT-162 rule 5, PLAT-164 rule 4). */
export function writesToInstallDir(): false {
  return false
}

/** Malformed XDG overrides fall back to the default with a log line (PLAT-164 rule 2). */
export function xdgOverrideValid(value: string): boolean {
  return value.startsWith('/') && !value.includes('\0')
}

/** Sign-out on a shared device clears every web store for the origin (PLAT-165 rule 3). */
export const SHARED_DEVICE_SIGNOUT_CLEARS = ['indexeddb', 'cache-storage', 'local-storage'] as const

/** A quota-exceeded error pauses sync instead of corrupting data (PLAT-165 rule 4). */
export type QuotaExceededAction = 'pause-sync-named-error'

export function quotaExceededAction(): QuotaExceededAction {
  return 'pause-sync-named-error'
}
