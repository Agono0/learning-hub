/**
 * An IndexedDB open the browser refused, stated instead of swallowed (spec 25, T4).
 *
 * `indexedDB.open` does not throw: it fires `onerror` and rejects the promise the caller built
 * around it. That is why the `localStorage` wrapper cannot cover it, and why these two stores were
 * the last unguarded writes: the rejection reached the caller, the caller's own path handled it, and
 * the person was never told that nothing would be stored.
 *
 * Both stores now hand the rejection to the same record the shell notice reads. What is asserted
 * here is the record and the sentence on screen, not the rejection: the rejection is the behaviour
 * that already worked, and a test for it alone would have passed before this change.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { StorageFailureNotice } from '../../src/components/StorageFailureNotice'
import { clearDeviceStorageFailures, deviceStorageFailures } from '../../src/lib/device-storage'
import { IndexedDbQueueStore } from '../../src/lib/collab-queue'
import { createPackImportAdapters } from '../../src/lib/pack-store'

const realLocalStorage = window.localStorage
const realIndexedDb = (globalThis as { indexedDB?: IDBFactory }).indexedDB

const NOT_STORED =
  'Storage is full or blocked, so the change you just made applies to this visit only and will not survive a reload.'

/**
 * An IndexedDB whose `open` always fails the way a blocked one does: the request fires `onerror`.
 * happy-dom has no IndexedDB at all, so without this the stores take their "unavailable" branch and
 * never reach the failure path this test is about.
 */
function refuseIndexedDb() {
  ;(globalThis as { indexedDB?: unknown }).indexedDB = {
    open() {
      const request = {
        onsuccess: null as null | (() => void),
        onerror: null as null | (() => void),
        onupgradeneeded: null as null | (() => void),
        onblocked: null as null | (() => void),
        result: null,
        error: Object.assign(new Error('The operation failed because access was denied.'), {
          name: 'SecurityError',
        }),
      }
      setTimeout(() => request.onerror?.(), 0)
      return request
    },
  }
}

function pageText(): string {
  return (document.body.textContent ?? '').replace(/\s+/g, ' ')
}

beforeEach(() => {
  clearDeviceStorageFailures()
})

afterEach(() => {
  cleanup()
  Object.defineProperty(window, 'localStorage', { configurable: true, value: realLocalStorage })
  ;(globalThis as { indexedDB?: unknown }).indexedDB = realIndexedDb
})

describe('a store the browser refused to open', () => {
  it('records the failure and the notice says the change will not survive a reload', async () => {
    refuseIndexedDb()

    // The queue store's own promise still rejects; that path is unchanged and not what is tested.
    await expect(IndexedDbQueueStore.open()).rejects.toBeTruthy()

    await waitFor(() => expect(deviceStorageFailures().length).toBeGreaterThan(0))
    const failure = deviceStorageFailures()[0]
    expect(failure.key).toBe('collab_queue')
    expect(failure.kind).toBe('write')
    expect(failure.reason).toBe('blocked')

    render(<StorageFailureNotice />)
    await waitFor(() => expect(pageText()).toContain('This device is not saving changes'))
    expect(pageText()).toContain(NOT_STORED)
  })

  it('records a refused pack-bytes store under its own key', async () => {
    refuseIndexedDb()

    const adapters = createPackImportAdapters()
    await expect(
      adapters.saveFile('rain-soft', 'rain.wav', new Uint8Array([1, 2, 3])),
    ).rejects.toBeTruthy()

    await waitFor(() => expect(deviceStorageFailures().length).toBeGreaterThan(0))
    const failure = deviceStorageFailures()[0]
    expect(failure.key).toBe('learning-hub-ambient')
    expect(failure.kind).toBe('write')
    expect(failure.reason).toBe('blocked')
  })
})
