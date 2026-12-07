/**
 * @file apps/web/tests/ontological-shift-studio-arabic.test.ts
 * @description The Ontological Shift studio's copy comes from the catalog, in both locales (#2457).
 *
 * Same risk as the Dual-Process studio: 47 English strings that a missing key would turn into raw
 * `s4m.ontologicalshift.NN` text on screen. These render the real component in each locale.
 */
import { describe, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import React from 'react'
import { OntologicalShiftStudio } from '../src/components/OntologicalShiftStudio'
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

describe('Ontological Shift studio copy', () => {
  it('renders the Arabic heading and stage chrome', () => {
    locale.value = 'ar'
    const html = renderToString(React.createElement(OntologicalShiftStudio))

    expect(html).toContain(ar['s4m.ontologicalshift.01'])
    expect(html).toContain(ar['s4m.ontologicalshift.02'])
  })

  it('renders the English heading in the English locale', () => {
    locale.value = 'en'
    const html = renderToString(React.createElement(OntologicalShiftStudio))

    expect(html).toContain(en['s4m.ontologicalshift.01'])
    expect(html).toContain(en['s4m.ontologicalshift.02'])
  })

  it('never leaves a raw key on screen', () => {
    for (const value of ['ar', 'en']) {
      locale.value = value
      const html = renderToString(React.createElement(OntologicalShiftStudio))
      expect(html, value).not.toContain('s4m.ontologicalshift.')
    }
  })

  it('has an Arabic value for every English one, with no empty or Latin-only entries', () => {
    const keys = Object.keys(en).filter((key) => key.startsWith('s4m.ontologicalshift.'))
    // 79 keys live under this prefix, not the 47 the lane's body counted: 47 was the number of
    // strings that tranche keyed. The assertion went up to the measured count, not down to the claim.
    expect(keys.length).toBe(79)
    for (const key of keys) {
      const text = ar[key as keyof typeof ar]
      expect(text, key).toBeTruthy()
      expect(text.trim(), key).not.toBe('')
      expect(text, key).toMatch(/[\u0600-\u06ff]/)
    }
  })
})
