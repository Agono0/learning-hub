/**
 * A device whose storage is full or blocked, on `/settings/shortcuts` (spec 25, T4).
 *
 * The T4 done row says a storage or network failure states its error instead of a blank. This
 * screen reads and writes the global quick-capture setting through `settings-store`, which called
 * `localStorage` outside any try/catch: a blocked read threw `SecurityError` out of render, so the
 * page showed nothing at all, and a full write threw `QuotaExceededError`, losing the choice with
 * no word to the person.
 *
 * The storage stub replaces `window.localStorage` whole rather than patching `Storage.prototype`,
 * because the happy-dom instance keeps its own reference to the prototype method and would carry a
 * throwing stub into the next case.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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

beforeEach(() => {
  // The failure recorder is module state: one case must not see the previous case's failure.
  clearSettingStorageFailures()
})

afterEach(() => {
  cleanup()
  Object.defineProperty(window, 'localStorage', { configurable: true, value: realLocalStorage })
})

describe('/settings/shortcuts when this device cannot store the setting', () => {
  it('still renders, and says the switch is showing the default rather than a saved choice', () => {
    stubStorage({ read: true, write: true })

    expect(() => render(<PlatformShortcutsPanel />)).not.toThrow()

    expect(pageText()).toContain('Keyboard shortcuts')
    expect(pageText()).toMatch(/cannot store the setting/i)
    expect(pageText()).toMatch(/shows the default rather than your saved choice/i)
  })

  it('keeps the choice for the visit and says it will not survive a reload', () => {
    stubStorage({ write: true })

    render(<PlatformShortcutsPanel />)
    const toggle = screen.getByRole('switch')
    expect(toggle.getAttribute('aria-checked')).toBe('false')

    fireEvent.click(toggle)

    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true')
    expect(pageText()).toMatch(/applies to this visit only and will not survive a reload/i)
  })

  it('says nothing about storage when the device stores the setting normally', () => {
    render(<PlatformShortcutsPanel />)
    fireEvent.click(screen.getByRole('switch'))

    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true')
    expect(pageText()).not.toMatch(/cannot store the setting/i)
  })
})
