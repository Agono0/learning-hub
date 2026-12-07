/**
 * @file apps/web/tests/dual-process-studio-arabic.test.ts
 * @description The Dual-Process studio's copy comes from the catalog, in both locales (#2457).
 *
 * The studio printed 48 English strings with no translator call at all. The risk with a change like
 * that is silent: the keys resolve to nothing and the studio renders `s4m.dualprocess.01` where a
 * heading used to be. These tests render the real component in each locale and read the HTML.
 */
import { describe, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import React from 'react'
import { DualProcessStudio } from '../src/components/DualProcessStudio'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/s4-ar-studios'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/s4-ar-studios.ar'

const locale = vi.hoisted(() => ({ value: 'ar' }))

vi.mock('../src/lib/settings-store', () => {
  const read = (key: string) => (key === 'language.locale' ? locale.value : undefined)
  return {
    useStoredSetting: read,
    readStoredSetting: read,
    SETTINGS_CHANGED_EVENT: 'lh-settings-changed',
  }
})

describe('Dual-Process studio copy', () => {
  it('renders the Arabic heading and stage names', () => {
    locale.value = 'ar'
    const html = renderToString(React.createElement(DualProcessStudio))

    expect(html).toContain(ar['s4m.dualprocess.01'])
    expect(html).toContain(ar['s4m.dualprocess.03'])
    expect(html).toContain(ar['s4m.dualprocess.13'])
  })

  it('renders the English heading in the English locale', () => {
    locale.value = 'en'
    const html = renderToString(React.createElement(DualProcessStudio))

    expect(html).toContain(en['s4m.dualprocess.03'])
    expect(html).toContain(en['s4m.dualprocess.13'])
  })

  it('never leaves a raw key on screen', () => {
    for (const value of ['ar', 'en']) {
      locale.value = value
      const html = renderToString(React.createElement(DualProcessStudio))
      expect(html, value).not.toContain('s4m.dualprocess.')
    }
  })

  it('has an Arabic value for every English one, with no empty or Latin-only entries', () => {
    const keys = Object.keys(en).filter((key) => key.startsWith('s4m.dualprocess.'))
    // 77 keys live under this prefix, not the 48 the lane's body counted: 48 was the number of
    // strings that tranche keyed. The assertion went up to the measured count, not down to the claim.
    expect(keys.length).toBe(77)
    for (const key of keys) {
      const text = ar[key as keyof typeof ar]
      expect(text, key).toBeTruthy()
      expect(text.trim(), key).not.toBe('')
      expect(text, key).toMatch(/[\u0600-\u06ff]/)
    }
  })
})
