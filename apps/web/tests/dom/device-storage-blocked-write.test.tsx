/**
 * A blocked write on a real screen, with the shell's notice beside it (spec 25, T4).
 *
 * `/elaborative-interrogation` keeps its facts in `localStorage` and writes them from an effect that
 * runs on mount. On a device with storage full or blocked that write used to throw out of the
 * effect, which is the case the T4 done row rules out: a storage failure has to state itself
 * instead of taking the screen down.
 *
 * The notice is rendered here the way the shell mounts it, so this also proves the wiring: a
 * `device-storage` failure has to reach the same notice the settings store feeds. A notice that
 * only read the settings store would leave this screen silent, and the test would fail.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import ElaborativeInterrogationPage from '../../app/elaborative-interrogation/page'
import { StorageFailureNotice } from '../../src/components/StorageFailureNotice'
import { clearDeviceStorageFailures } from '../../src/lib/device-storage'
import { clearSettingStorageFailures } from '../../src/lib/settings-store'

const realLocalStorage = window.localStorage

function blockWrites() {
  const store = new Map<string, string>()
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem(key: string) {
        return store.get(key) ?? null
      },
      setItem() {
        throw Object.assign(new Error('The quota has been exceeded.'), {
          name: 'QuotaExceededError',
        })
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

function pageText(): string {
  return (document.body.textContent ?? '').replace(/\s+/g, ' ')
}

beforeEach(() => {
  clearDeviceStorageFailures()
  clearSettingStorageFailures()
})

afterEach(() => {
  cleanup()
  Object.defineProperty(window, 'localStorage', { configurable: true, value: realLocalStorage })
})

describe('a page that saves to the device when the device is full', () => {
  it('stays on screen, and the notice says the change will not survive a reload', async () => {
    blockWrites()

    expect(() =>
      render(
        <>
          <StorageFailureNotice />
          <ElaborativeInterrogationPage />
        </>,
      ),
    ).not.toThrow()

    await waitFor(() => expect(pageText()).toContain('Elaborative Interrogation'))
    await waitFor(() => expect(pageText()).toContain('This device is not saving changes'))
    expect(pageText()).toMatch(/the change you just made applies to this visit only/i)
  })

  it('says nothing when the device saves normally', async () => {
    render(
      <>
        <StorageFailureNotice />
        <ElaborativeInterrogationPage />
      </>,
    )

    await waitFor(() => expect(pageText()).toContain('Elaborative Interrogation'))
    expect(pageText()).not.toContain('This device is not saving changes')
  })
})
