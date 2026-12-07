'use client'

/**
 * Device storage that cannot throw into a render or an effect (spec 25, T4).
 *
 * `localStorage.setItem` throws when the device is full (`QuotaExceededError`) and when storage is
 * blocked outright (`SecurityError`: private mode, a locked-down profile, a full disk). A call
 * inside a `useEffect` or an event handler then throws where the person cannot see it: React logs
 * it, the screen keeps the value it just showed, and nothing was stored.
 *
 * This module is the one place a device write is allowed to fail: it returns `false` instead of
 * throwing and records the failure. `StorageFailureNotice` reads that record alongside the settings
 * store's own, so a blocked write on any screen reaches the one notice the shell mounts.
 *
 * What it does not do: it does not retry, it does not fall back to memory, and it does not make the
 * caller's value survive a reload. The value is simply not stored, and the caller can tell.
 */

/** Custom event name broadcast when a device read or write fails. */
export const DEVICE_STORAGE_FAILURE_EVENT = 'lh-device-storage-failure'

/** Which key failed, which way, and which side of the operation it was. */
export interface DeviceStorageFailure {
  key: string
  kind: 'read' | 'write'
  reason: 'blocked' | 'full' | 'unknown'
}

const failures = new Map<string, DeviceStorageFailure>()

function reasonOf(error: unknown): DeviceStorageFailure['reason'] {
  const name = error instanceof Error ? error.name : ''
  const message = error instanceof Error ? error.message : ''
  if (/quota/i.test(name) || /quota/i.test(message)) return 'full'
  if (/security/i.test(name) || /security|blocked|denied/i.test(message)) return 'blocked'
  return 'unknown'
}

function record(key: string, kind: 'read' | 'write', reason: DeviceStorageFailure['reason']): void {
  failures.set(key, { key, kind, reason })
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<DeviceStorageFailure>(DEVICE_STORAGE_FAILURE_EVENT, {
        detail: { key, kind, reason },
      }),
    )
  }
}

/**
 * Records a failure that a caller met itself, in the same record the notice reads. IndexedDB and the
 * Cache API reject instead of throwing, so the wrapper above cannot cover them: the caller catches
 * its own rejection and hands it here, and the screen says what happened instead of nothing.
 */
export function noteDeviceStorageFailure(
  key: string,
  kind: DeviceStorageFailure['kind'],
  error: unknown,
): void {
  record(key, kind, reasonOf(error))
}

/**
 * Writes one value to `localStorage`. Returns false when the device refused it; never throws.
 * `raw` is stored as given, so callers that keep JSON keep doing their own `JSON.stringify`.
 */
export function writeDeviceStorage(key: string, raw: string): boolean {
  try {
    window.localStorage.setItem(key, raw)
    return true
  } catch (error) {
    record(key, 'write', reasonOf(error))
    return false
  }
}

/**
 * Reads one value from `localStorage`. Returns `null` when the key is absent or the device refused
 * the read; never throws. A blocked read is recorded the same way a blocked write is.
 */
export function readDeviceStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch (error) {
    record(key, 'read', reasonOf(error))
    return null
  }
}

/** Removes one key from `localStorage`. Returns false when the device refused; never throws. */
export function removeDeviceStorage(key: string): boolean {
  try {
    window.localStorage.removeItem(key)
    return true
  } catch (error) {
    record(key, 'write', reasonOf(error))
    return false
  }
}

/**
 * Writes one value to `sessionStorage`. Same contract as `writeDeviceStorage`: false on refusal,
 * never a throw. Session storage fails for the same reasons (blocked in private mode, a full disk).
 */
export function writeSessionStorage(key: string, raw: string): boolean {
  try {
    window.sessionStorage.setItem(key, raw)
    return true
  } catch (error) {
    record(key, 'write', reasonOf(error))
    return false
  }
}

/** Every key this device refused since the page loaded, newest failure per key. */
export function deviceStorageFailures(): DeviceStorageFailure[] {
  return [...failures.values()]
}

/** Forget every recorded failure. Used by tests, and by a page that wants a fresh start. */
export function clearDeviceStorageFailures(): void {
  failures.clear()
}
