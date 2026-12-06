/**
 * A device whose storage is full or blocked, on a settings screen (spec 25, T4).
 *
 * The T4 done row says a storage or network failure states its error instead of a blank. Before the
 * store fix, `readStoredSetting` called `localStorage.getItem` outside any try/catch, so a blocked
 * device threw `SecurityError` out of the mount effect and the screen rendered nothing at all;
 * `writeStoredSetting` called `setItem` outside any try/catch, so a full device threw
 * `QuotaExceededError` on a switch and the choice was lost with no word.
 *
 * The control under test is a device-scoped boolean drawn straight from the registry, which is how
 * most settings screens write (`RegistryRow`). These cases used to drive the global-capture switch
 * on `/settings/shortcuts`; that switch is gone because no shell registers a global hotkey, and the
 * store behaviour it happened to exercise is what these cases are about, so they now drive a
 * control that still exists.
 *
 * The disclosure lives once, mounted by the shell, not in each surface. These cases render the
 * notice and the control together, so a notice that only existed inside the surface would fail here.
 *
 * The storage stub replaces `window.localStorage` whole rather than patching `Storage.prototype`,
 * because the happy-dom instance keeps its own reference to the prototype method and would carry a
 * throwing stub into the next case.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StorageFailureNotice } from '../../src/components/StorageFailureNotice'
import { RegistryRow } from '../../src/components/settings/RegistryRow'
import { clearSettingStorageFailures } from '../../src/lib/settings-store'

/** A device-scoped boolean the registry declares, so the row renders a switch that writes. */
const SETTING_ID = 'capture.scan.handwriting'

const realLocalStorage = window.localStorage

/** A storage that behaves like the real one, except for the half that throws. */
function stubStorage(failing: { read?: boolean; write?: boolean }) {
  const store = new Map<string, string>()
  const stub = {
    getItem(key: string) {
      if (failing.read) throw new Error('SecurityError: storage is blocked')
      return store.get(key) ?? null
    },
    setItem(key: string, value: string) {
      if (failing.write) throw new Error('QuotaExceededError: storage is full')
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
  }
  Object.defineProperty(window, 'localStorage', { configurable: true, value: stub })
}

function pageText(): string {
  return (document.body.textContent ?? '').replace(/\s+/g, ' ')
}

function renderSettings() {
  // The shell mounts the notice; this renders the same pair, so a notice that only lived inside the
  // row, or only read the settings store, would fail here.
  return render(
    <>
      <StorageFailureNotice />
      <RegistryRow id={SETTING_ID} />
    </>,
  )
}

beforeEach(() => {
  // The failure recorder is module state: one case must not see the previous case's failure.
  clearSettingStorageFailures()
})

afterEach(() => {
  cleanup()
  Object.defineProperty(window, 'localStorage', { configurable: true, value: realLocalStorage })
})

describe('a settings screen when this device cannot store the setting', () => {
  it('still renders, and says the screens are showing defaults rather than saved values', () => {
    stubStorage({ read: true, write: true })

    expect(() => renderSettings()).not.toThrow()

    // The row still renders: getByRole throws when the screen came back blank.
    screen.getByRole('switch')
    expect(pageText()).toContain('This device is not saving changes')
    expect(pageText()).toMatch(/shows defaults rather than the values you saved/i)
  })

  it('records the refused write and says so, instead of dropping the click in silence', () => {
    stubStorage({ write: true })

    renderSettings()
    const toggle = screen.getByRole('switch')
    expect(toggle.getAttribute('aria-checked')).toBe('false')

    fireEvent.click(toggle)

    // `writeStoredSetting` answers false and dispatches nothing, so a registry-drawn switch stays
    // where it was. What must not happen is the click vanishing without a word, which is what this
    // case pins.
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false')
    expect(pageText()).toContain('This device is not saving changes')
  })

  it('says nothing about storage when the device stores the setting normally', () => {
    renderSettings()
    fireEvent.click(screen.getByRole('switch'))

    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true')
    expect(pageText()).not.toContain('This device is not saving changes')
  })
})
