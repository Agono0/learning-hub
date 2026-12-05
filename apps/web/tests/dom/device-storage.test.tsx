/**
 * `device-storage` is the one place a device write is allowed to fail (spec 25, T4).
 *
 * `localStorage.setItem` throws `QuotaExceededError` on a full device and `SecurityError` when
 * storage is blocked. Every call that can run inside a `useEffect` or an event handler used to throw
 * there, where the person cannot see it. The wrapper returns an outcome and records the failure.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  clearDeviceStorageFailures,
  deviceStorageFailures,
  readDeviceStorage,
  writeDeviceStorage,
} from '../../src/lib/device-storage'

const realLocalStorage = window.localStorage

function stubStorage(failing: { read?: 'blocked' | 'full'; write?: 'blocked' | 'full' }) {
  const store = new Map<string, string>()
  const error = (which: 'blocked' | 'full') =>
    which === 'full'
      ? Object.assign(new Error('The quota has been exceeded.'), { name: 'QuotaExceededError' })
      : Object.assign(new Error('The operation is insecure.'), { name: 'SecurityError' })
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem(key: string) {
        if (failing.read) throw error(failing.read)
        return store.get(key) ?? null
      },
      setItem(key: string, value: string) {
        if (failing.write) throw error(failing.write)
        store.set(key, value)
      },
      removeItem(key: string) {
        store.delete(key)
      },
      clear() {
        store.clear()
      },
      key: () => null,
      get length() {
        return store.size
      },
    },
  })
}

beforeEach(() => clearDeviceStorageFailures())

afterEach(() => {
  Object.defineProperty(window, 'localStorage', { configurable: true, value: realLocalStorage })
})

describe('device-storage', () => {
  it('stores the value and records nothing when the device works', () => {
    expect(writeDeviceStorage('lh.test', 'value')).toBe(true)
    expect(readDeviceStorage('lh.test')).toBe('value')
    expect(deviceStorageFailures()).toEqual([])
  })

  it('a full device returns false and records the full reason, instead of throwing', () => {
    stubStorage({ write: 'full' })

    expect(() => writeDeviceStorage('lh.test', 'value')).not.toThrow()
    expect(writeDeviceStorage('lh.test', 'value')).toBe(false)
    expect(deviceStorageFailures()).toEqual([{ key: 'lh.test', kind: 'write', reason: 'full' }])
  })

  it('a blocked device returns false and records the blocked reason', () => {
    stubStorage({ write: 'blocked' })

    expect(writeDeviceStorage('lh.test', 'value')).toBe(false)
    expect(deviceStorageFailures()).toEqual([{ key: 'lh.test', kind: 'write', reason: 'blocked' }])
  })

  it('a blocked read returns null and records a read, not a write', () => {
    stubStorage({ read: 'blocked' })

    expect(readDeviceStorage('lh.test')).toBeNull()
    expect(deviceStorageFailures()).toEqual([{ key: 'lh.test', kind: 'read', reason: 'blocked' }])
  })
})
