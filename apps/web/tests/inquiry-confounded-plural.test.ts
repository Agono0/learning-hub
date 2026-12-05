/**
 * The inquiry studio's "confounded" badge counts altered variables (s4m.inquirystudio.24).
 *
 * It was one fixed sentence: English printed "1 variables altered", and the Arabic could only be
 * right for one count. It is now a plural block in both locales (English one/other, Arabic all six
 * CLDR categories). Reverting either catalog entry to a flat template fails here.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios.ar'
import allowlist from '../../../scripts/plural-allowlist.json'

const KEY = 's4m.inquirystudio.24'

const latin = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\u200f|\u200e/g, '')

function say(locale: 'en' | 'ar', n: number): string {
  const { t } = createTranslator(locale, { en, ar })
  return latin(stripIsolates(t(KEY, { n })))
}

describe('confounded badge counts', () => {
  it('English reads "1 variable" and "2 variables"', () => {
    expect(say('en', 1)).toContain('1 variable altered')
    expect(say('en', 1)).not.toContain('variables')
    expect(say('en', 2)).toContain('2 variables altered')
  })

  it('Arabic changes form for every CLDR category, not one fixed sentence', () => {
    const forms = new Map<number, string>([
      [0, say('ar', 0)],
      [1, say('ar', 1)],
      [2, say('ar', 2)],
      [3, say('ar', 3)],
      [11, say('ar', 11)],
      [100, say('ar', 100)],
    ])
    // zero, one and two are words, not digits
    expect(forms.get(0)).not.toMatch(/\d/)
    expect(forms.get(1)).not.toMatch(/\d/)
    expect(forms.get(2)).not.toMatch(/\d/)
    // few (3 to 10) and many (11 to 99) carry the number and inflect the noun differently
    expect(forms.get(3)).toContain('3 متغيّرات')
    expect(forms.get(11)).toContain('11 متغيّرًا')
    expect(forms.get(100)).toContain('100 متغيّر')
    expect(new Set(forms.values()).size).toBe(6)
  })

  it('is no longer waved through the Arabic count gate as a fixed form', () => {
    expect(Object.keys(allowlist)).not.toContain(KEY)
    expect(ar[KEY]).toContain('plural')
    expect(en[KEY]).toContain('plural')
  })
})
