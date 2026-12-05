/**
 * /inquiry: the studio's own words come from the catalogs (s4m.inquirystudio.*).
 *
 * Every string in InquiryStudio.tsx was typed English, so an Arabic reader got an English screen
 * under an Arabic HUD. Mounted here once per locale and walked through all four tabs:
 *  - in `ar`, no English studio value survives on any tab, and the Arabic one is on screen;
 *  - in `en`, the English value is on screen, so the keys say the same words the literals did.
 * Reverting the component to literals fails the `ar` half (English stays, Arabic is absent).
 * Reverting only the Arabic catalog fails the parity half.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as studiosEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import { ar as studiosAr } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios.ar'
import { en as hudEn } from '@learning-hub/core/i18n/catalogs/lanes/s57-hud-keys'
import { ar as hudAr } from '@learning-hub/core/i18n/catalogs/lanes/s57-hud-keys.ar'

const locale = vi.hoisted(() => ({ current: 'en' as 'en' | 'ar' }))

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () =>
    createTranslator(locale.current, {
      en: { ...studiosEn, ...hudEn },
      ar: { ...studiosAr, ...hudAr },
    }),
}))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => locale.current }))

import { InquiryStudio } from '../../src/components/InquiryStudio'

const PREFIX = 's4m.inquirystudio.'
const keys = Object.keys(studiosEn).filter((k) => k.startsWith(PREFIX))
const val = (m: Record<string, string>, k: string) => m[k] ?? ''

/** The value with its placeholders cut out, split into the literal runs a render must contain. */
function runs(value: string): string[] {
  return value
    .split(/\{[a-z]+\}/)
    .map((r) => r.trim())
    .filter((r) => r.length > 0)
}

function textOf(): string {
  const attrs = Array.from(document.querySelectorAll('[placeholder],[aria-label]')).map(
    (el) => `${el.getAttribute('placeholder') ?? ''} ${el.getAttribute('aria-label') ?? ''}`,
  )
  return `${document.body.textContent ?? ''} ${attrs.join(' ')}`.replace(/\s+/g, ' ')
}

/** Everything the studio paints across its four tabs, one string per tab. */
function walkTabs(tabLabels: string[]): string {
  let seen = textOf()
  // Tab 1 is on screen at mount; tabs 2 to 4 are opened in order (tab 2 shows its empty state).
  for (const label of tabLabels.slice(1)) {
    fireEvent.click(screen.getByText(runs(label)[0]!, { exact: false }))
    seen += ` ${textOf()}`
  }
  return seen
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('InquiryStudio words come from the catalogs', () => {
  it('has an Arabic value for every English key, with the same placeholders', () => {
    expect(keys.length).toBeGreaterThan(50)
    for (const k of keys) {
      expect(val(studiosAr, k), k).not.toBe('')
      // An ICU plural (`{n, plural, ...}`) carries the same argument as a plain `{n}`; what has to
      // match is the argument name, not the syntax around it. Arabic needs the plural for a
      // counted noun, so requiring identical braces would force the wrong Arabic.
      const args = (s: string) =>
        Array.from(s.matchAll(/\{([a-z]+)[,}]/g))
          .map((m) => m[1])
          .sort()
          .join(',')
      expect(args(val(studiosAr, k)), k).toBe(args(val(studiosEn, k)))
    }
  })

  it('in Arabic, leaves no English studio wording on any tab', () => {
    locale.current = 'ar'
    render(<InquiryStudio />)
    const tabs = [4, 5, 6, 7].map((n) => val(studiosAr, `${PREFIX}0${n}`))
    const seen = walkTabs(tabs)
    const leftovers = keys.filter((k) => {
      const en = val(studiosEn, k)
      const ar = val(studiosAr, k)
      if (ar === en) return false
      return runs(en).some((r) => r.length > 12 && seen.includes(r))
    })
    expect(leftovers).toEqual([])
    // And the Arabic is what is on screen: the header and the four tab labels.
    expect(seen).toContain(val(studiosAr, `${PREFIX}01`))
    for (const t of tabs) expect(seen).toContain(runs(t)[0]!)
  })

  it('in English, paints the same words the literals did', () => {
    locale.current = 'en'
    render(<InquiryStudio />)
    const tabs = [4, 5, 6, 7].map((n) => val(studiosEn, `${PREFIX}0${n}`))
    const seen = walkTabs(tabs)
    expect(seen).toContain(val(studiosEn, `${PREFIX}01`))
    expect(seen).toContain(val(studiosEn, `${PREFIX}55`))
    for (const t of tabs) expect(seen).toContain(runs(t)[0]!)
  })
})
