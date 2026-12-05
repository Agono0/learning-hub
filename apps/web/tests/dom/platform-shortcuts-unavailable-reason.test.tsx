/**
 * /settings/shortcuts: the line explaining why the capture switch is disabled follows the reader's
 * language (#2768).
 *
 * core's `shown()` used to return an English sentence and the panel printed it, so the only
 * explanation on the page read "global capture is available on desktop." in Arabic too. core now
 * returns a reason code and the shells that have the feature, and the panel words it from the
 * catalogs. Fails on the old panel (code reading of the diff; never executed locally).
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { wordingCheck } from '@learning-hub/core/shells/unavailable'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform.ar'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'

// The Arabic lane arrives after mount in the app, so the translator is stood in by the two real
// catalogs for this lane: the words under test are the shipped ones, resolved without the loader.
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: (locale?: string) => {
    const catalog = locale === 'ar' ? ar : en
    return {
      locale: locale ?? 'en',
      dir: locale === 'ar' ? 'rtl' : 'ltr',
      t: (key: string, params?: Record<string, unknown>) =>
        (catalog[key] ?? key).replace(/\{(\w+)\}/g, (_m, name: string) => String(params?.[name] ?? '')),
    }
  },
}))
import { PlatformShortcutsPanel } from '../../src/components/PlatformShortcutsPanel'

afterEach(cleanup)

const KEYS = [
  'platform.shortcuts.unavailable.only-in',
  'platform.shortcuts.shell.desktop',
  'platform.shortcuts.shell.tab',
  'platform.shortcuts.shell.phone',
]

describe('capture switch reason', () => {
  it('is Arabic in Arabic and carries no English from core', async () => {
    render(<PlatformShortcutsPanel locale="ar" />)
    const note = (await screen.findByTestId('global-capture-shell-note')).textContent ?? ''
    expect(note).toContain(ar['platform.shortcuts.shell.desktop'])
    expect(note).not.toMatch(/global capture|available on/i)
  })

  it('is English in English', async () => {
    render(<PlatformShortcutsPanel locale="en" />)
    const note = (await screen.findByTestId('global-capture-shell-note')).textContent ?? ''
    expect(note).toBe('This switch works in the desktop app.')
  })

  it('has every key in both catalogs and never says coming soon', () => {
    for (const key of KEYS) {
      expect(en[key], `en ${key}`).toBeTruthy()
      expect(ar[key], `ar ${key}`).toBeTruthy()
      expect(wordingCheck(en[key]!).clean).toBe(true)
      expect(wordingCheck(ar[key]!).clean).toBe(true)
    }
  })
})
