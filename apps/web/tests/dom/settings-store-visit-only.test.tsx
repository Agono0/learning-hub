/**
 * A refused write keeps the choice for this visit, and a fresh store does not (spec 25, T4).
 *
 * `writeStoredSetting` answered false on a device that refused the write, recorded the failure, and
 * stored nothing: the choice was dropped on the spot while `StorageFailureNotice` told the person it
 * applies "to this visit only and will not survive a reload". The copy described a behaviour the
 * store did not have, and the old shortcuts panel only looked right because it held the value in its
 * own `useState`.
 *
 * These two cases are the claim in two halves, and neither is about copy: the value reads back from
 * the store in the same visit, and it is gone once the module state is fresh, which is what a reload
 * does. A test that only asserted the notice's sentence would pass against a store that dropped the
 * choice.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearSettingStorageFailures,
  clearVisitOnlySettings,
  readStoredSetting,
  writeStoredSetting,
} from '../../src/lib/settings-store'

/** A device-scoped boolean the registry declares, defaulting to false. */
const ID = 'capture.scan.handwriting'

const realLocalStorage = window.localStorage

/** A storage that reads like an empty device and refuses every write. */
function storageThatWillNotWrite() {
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError: storage is full')
      },
      removeItem: () => {},
      clear: () => {},
      key: () => null,
      length: 0,
    },
  })
}

beforeEach(() => {
  clearSettingStorageFailures()
  clearVisitOnlySettings()
  storageThatWillNotWrite()
})

afterEach(() => {
  clearVisitOnlySettings()
  clearSettingStorageFailures()
  Object.defineProperty(window, 'localStorage', { configurable: true, value: realLocalStorage })
})

describe('a setting this device refused to store', () => {
  it('reads back as the choice that was made, for this visit', () => {
    expect(readStoredSetting<boolean>(ID)).toBe(false)

    expect(writeStoredSetting(ID, true)).toBe(false)

    expect(readStoredSetting<boolean>(ID)).toBe(true)
  })

  it('is gone after a fresh store, which is what "will not survive a reload" means', async () => {
    writeStoredSetting(ID, true)
    expect(readStoredSetting<boolean>(ID)).toBe(true)

    // A reload: new module state over the same device storage, which never received the value.
    vi.resetModules()
    const fresh = await import('../../src/lib/settings-store')

    expect(fresh.readStoredSetting<boolean>(ID)).toBe(false)
  })
})
