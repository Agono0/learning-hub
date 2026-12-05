/**
 * @file index.ts
 * @description Device identity outside the database (spec 25, PLAT-956).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. The identity lives in localStorage rather than the database because sync
 * snapshots travel between devices wholesale and a database-resident identity would collide
 * (rule 1). The id is stable per device and not a secret (rule 6); platform detection is a
 * display hint only (rule 3); non-window contexts get the empty-id identity (rule 5).
 */

/** Where the stable id and the editable label live (rules 1-2). */
export const DEVICE_ID_STORAGE_KEY = 'lh-device-id'
export const DEVICE_NAME_STORAGE_KEY = 'lh-device-name'

export const DEVICE_PLATFORMS = ['web', 'windows', 'android', 'other'] as const
export type DevicePlatform = (typeof DEVICE_PLATFORMS)[number]

export interface DeviceIdentity {
  /** Empty only off-browser; callers tolerate it and never persist it (rule 5). */
  deviceId: string
  /** The label other devices show in the roster (rule 2). */
  name: string
  platform: DevicePlatform
}

/** What a server-side or non-window caller sees (rule 5). */
export const SERVER_DEVICE_IDENTITY: DeviceIdentity = {
  deviceId: '',
  name: 'This device',
  platform: 'other',
}

/** Any Tauri runtime counts as the Windows shell today (rule 3). */
export function devicePlatform(userAgent: string | null, isTauri: boolean): DevicePlatform {
  if (userAgent === null) return 'other'
  if (/android/i.test(userAgent)) return 'android'
  if (isTauri || /tauri|LearningHUB/i.test(userAgent)) return 'windows'
  return 'web'
}

/** The empty id is never written to storage and never sent as an identity (rule 5). */
export function deviceIdPersistable(deviceId: string): boolean {
  return deviceId.trim() !== ''
}

/** A snapshot from another device never rewrites this device's id (rule 1, acceptance 2). */
export function snapshotImportKeepsDeviceId(): true {
  return true
}

/** Clearing site data yields a new device as far as sync is concerned (rule 1, accepted). */
export function clearedStorageYieldsNewDevice(): true {
  return true
}

/** The id authenticates nothing; it is a roster key, not a credential (rule 6). */
export function deviceIdIsSecret(): false {
  return false
}

/** Fallback label per platform when the user has not renamed the device (rule 2). */
export function defaultDeviceLabel(platform: DevicePlatform): string {
  if (platform === 'android') return 'Android device'
  if (platform === 'windows') return 'Desktop app'
  if (platform === 'web') return 'This browser'
  return 'This device'
}
