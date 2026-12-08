/**
 * Spec 16.76 UIC-003 rule 6 and its acceptance line "the banner and dismiss label show in Arabic":
 * the offline banner's text is resolved per locale rather than hard coded in English.
 *
 * The banner itself renders nothing on the server (it waits for hydration and for the offline
 * event), so these tests read the strings the component renders through `offlineBannerTexts`.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { en as offlineBannerEn } from '@learning-hub/core/i18n/catalogs/lanes/offline-banner'
import { ar as offlineBannerAr } from '@learning-hub/core/i18n/catalogs/lanes/offline-banner.ar'
import { offlineBannerTexts } from '@/ui/offline-banner-strings'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const componentSource = readFileSync(join(WEB, 'src/ui/OfflineBanner.tsx'), 'utf8')

const ARABIC = /[\u0600-\u06FF]/

describe('offline banner strings', () => {
  it('has the same keys in English and Arabic, none empty', () => {
    expect(Object.keys(offlineBannerAr).sort()).toEqual(Object.keys(offlineBannerEn).sort())
    for (const [key, value] of Object.entries({ ...offlineBannerEn, ...offlineBannerAr })) {
      expect(value.trim().length, key).toBeGreaterThan(0)
    }
  })

  it('shows Arabic text and a right to left row for Arabic', () => {
    const ar = offlineBannerTexts('ar', 'offline', 'latn')
    expect(ar.dir).toBe('rtl')
    for (const [key, value] of Object.entries(ar)) {
      if (key === 'dir') continue
      expect(ARABIC.test(value as string), key).toBe(true)
    }
    expect(ar.title).not.toBe(offlineBannerTexts('en', 'offline', 'latn').title)
    expect(ar.dismiss).not.toBe(offlineBannerTexts('en', 'offline', 'latn').dismiss)
  })

  it('keeps English, and falls back to it for a locale without a catalog', () => {
    const en = offlineBannerTexts('en', 'offline', 'latn')
    expect(en.dir).toBe('ltr')
    expect(en.title).toBe(offlineBannerEn['offlineBanner.title'])
    expect(ARABIC.test(en.body)).toBe(false)
    const unknown = offlineBannerTexts('fr-FR', 'offline', 'latn')
    expect(unknown.title).toBe(en.title)
    expect(unknown.dir).toBe('ltr')
  })

  // The strings module is only worth anything if the banner renders from it. Reading the source is
  // the cheap guard: the component resolves its text through offlineBannerTexts and carries no
  // English sentence of its own.
  it('renders from the resolved strings rather than hard-coded English', () => {
    expect(componentSource).toContain('offlineBannerTexts(')
    for (const value of Object.values(offlineBannerEn)) {
      expect(componentSource).not.toContain(value)
    }
    expect(componentSource).toContain('{title}')
    expect(componentSource).toContain('aria-label={dismiss}')
  })

  it('resolves a regional Arabic tag to Arabic, not English', () => {
    const eg = offlineBannerTexts('ar-EG', 'offline', 'latn')
    expect(eg.dir).toBe('rtl')
    expect(ARABIC.test(eg.body)).toBe(true)
  })
})
