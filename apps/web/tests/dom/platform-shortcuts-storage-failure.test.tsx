/**
 * A device whose storage is full or blocked, on a settings screen (spec 25, T4).
 *
 * The T4 done row says a storage or network failure states its error instead of a blank. Before the
 * store fix, `readStoredSetting` called `localStorage.getItem` outside any try/catch, so a blocked
 * device threw `SecurityError` out of the mount effect and `/settings/shortcuts` rendered nothing at
 * all; `writeStoredSetting` called `setItem` outside any try/catch, so a full device threw
 * `QuotaExceededError` on the toggle and the choice was lost with no word.
 *
 * The disclosure lives once, mounted by the shell, not in each surface. These cases render the
 * notice and the panel together, so a notice that only existed inside the panel would fail here.
 *
 * The storage stub replaces `window.localStorage` whole rather than patching `Storage.prototype`,
 * because the happy-dom instance keeps its own reference to the prototype method and would carry a
 * throwing stub into the next case.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StorageFailureNotice } from '../../src/components/StorageFailureNotice'
import { PlatformShortcutsPanel } from '../../src/components/PlatformShortcutsPanel'
import { clearSettingStorageFailures } from '../../src/lib/settings-store'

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
  // panel, or only read the settings store, would fail here.
  return render(
    <>
      <StorageFailureNotice />
      <PlatformShortcutsPanel />
    </>,
  )
}

beforeEach(() => {
  // The global-capture switch is disabled outside the native desktop shell, and a click on a
  // disabled switch changes nothing. detectShell reads this marker, so setting it puts the panel
  // in the desktop shell where the switch is live and the storage behaviour can be exercised.
  Object.defineProperty(window, '__TAURI_INTERNALS__', { configurable: true, value: {} })
  // The failure recorder is module state: one case must not see the previous case's failure.
  clearSettingStorageFailures()
})

afterEach(() => {
  cleanup()
  delete (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__
  Object.defineProperty(window, 'localStorage', { configurable: true, value: realLocalStorage })
})

describe('a settings screen when this device cannot store the setting', () => {
  it('still renders, and says the screens are showing defaults rather than saved values', () => {
    stubStorage({ read: true, write: true })

    expect(() => renderSettings()).not.toThrow()

    expect(pageText()).toContain('Keyboard shortcuts')
    expect(pageText()).toContain('This device is not saving changes')
    expect(pageText()).toMatch(/shows defaults rather than the values you saved/i)
  })

  it('keeps the choice for the visit and says it will not survive a reload', () => {
    stubStorage({ write: true })

    renderSettings()
    const toggle = screen.getByRole('switch')
    expect(toggle.getAttribute('aria-checked')).toBe('false')

    fireEvent.click(toggle)

    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true')
    expect(pageText()).toMatch(/applies to this visit only and will not survive a reload/i)
  })

  it('says nothing about storage when the device stores the setting normally', () => {
    renderSettings()
    fireEvent.click(screen.getByRole('switch'))

    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true')
    expect(pageText()).not.toContain('This device is not saving changes')
  })
})
