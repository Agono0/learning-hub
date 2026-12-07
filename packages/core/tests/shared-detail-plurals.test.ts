/**
 * The two counters on the shared-detail page that count something: how many
 * items a version holds, and how many more there are past the first fifty.
 *
 * Both were interpolated into a plain template ("{count} items"), which renders
 * "1 items" in English and one fixed Arabic form for every count. Each now
 * carries a plural block with all six Arabic categories, so this file renders
 * 0, 1, 2, 3, 11 and 100 and pins the exact text, then does the same for
 * English, which has one and other only.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator, pluralCategory, validateMessage } from '../src/i18n'
import { en } from '../src/i18n/catalogs/lanes/s6j-product-areas'
import { ar } from '../src/i18n/catalogs/lanes/s6j-product-areas.ar'

/** The catalog wraps every interpolated value in FSI/PDI for Arabic (src/i18n/isolate.ts); these cases assert the wrapped form. */
const iso = (value: string | number) => `\u2068${value}\u2069`

const COUNTS = [0, 1, 2, 3, 11, 100]
const CATEGORIES = ['zero', 'one', 'two', 'few', 'many', 'other']

const ARABIC: Array<{ key: string; text: string[] }> = [
  {
    key: 'sharedDetail.itemsCount',
    text: [
      'لا عناصر',
      'عنصر واحد',
      'عنصران',
      `${iso(3)} عناصر`,
      `${iso(11)} عنصرًا`,
      `${iso(100)} عنصر`,
    ],
  },
  {
    key: 'sharedDetail.moreItems',
    text: [
      '…ولا شيء آخر',
      '…وواحد آخر',
      '…واثنان آخران',
      `…و${iso(3)} أخرى`,
      `…و${iso(11)} أخرى`,
      `…و${iso(100)} أخرى`,
    ],
  },
]

const ENGLISH: Array<{ key: string; one: string; other: string }> = [
  { key: 'sharedDetail.itemsCount', one: '1 item', other: '3 items' },
  { key: 'sharedDetail.moreItems', one: '…and 1 more', other: '…and 3 more' },
]

describe('the shared-detail counters in Arabic', () => {
  it('runs the six counts through the six categories', () => {
    expect(COUNTS.map((n) => pluralCategory('ar', n))).toEqual(CATEGORIES)
  })

  it('carries all six categories in each template, so no count falls back', () => {
    for (const { key } of ARABIC) {
      expect({ key, problems: validateMessage('ar', ar[key]) }).toEqual({ key, problems: [] })
    }
  })

  for (const { key, text } of ARABIC) {
    it(`${key} renders 0, 1, 2, 3, 11 and 100`, () => {
      const t = createTranslator('ar', { ar })
      expect(COUNTS.map((count) => t.t(key, { count }))).toEqual(text)
    })
  }

  it('never prints a bare placeholder or the raw template', () => {
    const t = createTranslator('ar', { ar })
    for (const { key } of ARABIC) {
      for (const count of COUNTS) {
        const out = t.t(key, { count })
        expect(out).not.toContain('plural')
        expect(out).not.toContain('{count')
      }
    }
  })
})

describe('the shared-detail counters in English', () => {
  it('uses one and other', () => {
    const t = createTranslator('en', { en })
    for (const { key, one, other } of ENGLISH) {
      expect({ key, one: t.t(key, { count: 1 }), other: t.t(key, { count: 3 }) }).toEqual({
        key,
        one,
        other,
      })
    }
  })

  it('has the same keys in both locales', () => {
    for (const { key } of ARABIC) {
      expect({ key, en: typeof en[key], ar: typeof ar[key] }).toEqual({
        key,
        en: 'string',
        ar: 'string',
      })
    }
  })
})
