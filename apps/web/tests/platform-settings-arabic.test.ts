/**
 * The five platform settings pages read in Arabic.
 *
 * The panels rendered English sentences from the catalog while their Arabic catalog did not exist,
 * so an Arabic reader on /settings/platform got the whole surface in English. The Arabic lane ships
 * with the English one now, and this suite holds the two together: a key added to English without
 * Arabic fails here rather than on the screen.
 *
 * Six values are platform names - Android, iOS, macOS, Windows - and stay as they are in both
 * languages, so they are the only entries allowed to carry no Arabic letters.
 */
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform.ar'

/** Product names, identical in both languages on purpose. */
const PLATFORM_NAMES = new Set([
  'platform.failure.option.android',
  'platform.failure.option.ios',
  'platform.failure.option.macos',
  'platform.failure.option.windows',
  'platform.surface.platform.android',
  'platform.surface.platform.ios',
])

const ARABIC = /[\u0600-\u06FF]/

describe('the platform settings catalog', () => {
  it('has an Arabic string for every English key', () => {
    const missing = Object.keys(en).filter((key) => !(key in ar))
    expect(missing).toEqual([])
  })

  it('translates every string that is not a product name', () => {
    const untranslated = Object.entries(ar)
      .filter(([key, value]) => !PLATFORM_NAMES.has(key) && !ARABIC.test(value))
      .map(([key]) => key)
    expect(untranslated).toEqual([])
  })

  it('keeps the product names readable as products', () => {
    for (const key of PLATFORM_NAMES) {
      expect(ar[key as keyof typeof ar]).toBe(en[key as keyof typeof en])
    }
  })

  it('leaves no string empty on either side', () => {
    expect(Object.values(en).filter((v) => v.trim() === '')).toEqual([])
    expect(Object.values(ar).filter((v) => v.trim() === '')).toEqual([])
  })
})
