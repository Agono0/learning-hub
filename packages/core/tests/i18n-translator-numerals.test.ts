import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import { formatNumber } from '../src/i18n/index'

const catalogs = {
  en: { 'k.page': 'page {page} of {total}', 'k.name': 'name {name}' },
  ar: { 'k.page': 'صفحة {page} من {total}', 'k.name': 'الاسم {name}' },
}

/**
 * The digits a printed number is written in are the app's number formatter's business, not the
 * sheet's: the sheet passes the reader's preference and the formatter resolves it (DSG-2803 rule 4).
 * The convention itself is undecided, so these cases pin that the sheet follows the formatter
 * rather than deciding anything of its own.
 */
// A value interpolated into an Arabic message is bidi-isolated by default (LAN-003 rule 2), so
// each expected string wraps its numbers and its Latin name in FSI/PDI; the digits themselves are
// what these cases are about.
const iso = (text: string) => `\u2068${text}\u2069`

describe('digits inside a translated string (DSG-2803 rule 4)', () => {
  it('writes a number exactly as before when the surface asked for no numeral preference', () => {
    expect(createTranslator('ar', catalogs).t('k.page', { page: 2, total: 4 })).toBe(
      `صفحة ${iso('2')} من ${iso('4')}`,
    )
  })

  it('writes what the app formatter writes, for the preference it is given', () => {
    for (const numerals of ['auto', 'latn', 'arab'] as const) {
      const t = createTranslator('ar', catalogs, { numerals })
      expect(t.t('k.page', { page: 2, total: 4 })).toBe(
        `صفحة ${iso(formatNumber(2, 'ar', undefined, numerals))} من ${iso(formatNumber(4, 'ar', undefined, numerals))}`,
      )
    }
  })

  it('reaches Arabic-Indic digits when the reader chose them', () => {
    const t = createTranslator('ar', catalogs, { numerals: 'arab' })
    expect(t.t('k.page', { page: 2, total: 4 })).toBe(`صفحة ${iso('٢')} من ${iso('٤')}`)
  })

  it('keeps Latin digits for latn, and follows the reader for auto', () => {
    const latn = createTranslator('ar', catalogs, { numerals: 'latn' })
    expect(latn.t('k.page', { page: 12, total: 40 })).toBe(`صفحة ${iso('12')} من ${iso('40')}`)
    // 'auto' is the default state of a reader who never opened the setting, and since ff6c96a9f it
    // resolves an Arabic base language to Arabic-Indic rather than Latin (format-options.ts, LAN-006).
    const auto = createTranslator('ar', catalogs, { numerals: 'auto' })
    expect(auto.t('k.page', { page: 12, total: 40 })).toBe(`صفحة ${iso('١٢')} من ${iso('٤٠')}`)
  })

  it('never rewrites a string param, so a name keeps its own digits', () => {
    const t = createTranslator('ar', catalogs, { numerals: 'arab' })
    expect(t.t('k.name', { name: 'Chapter 3' })).toBe(`الاسم ${iso('Chapter 3')}`)
  })

  it('leaves a plural template to its own path', () => {
    const t = createTranslator(
      'en',
      { en: { 'k.count': '{count, plural, one {# card} other {# cards}}' } },
      { numerals: 'arab' },
    )
    // A counted number renders through the app formatter since f7d8614a, so a plural template gets
    // the same digits a flat number would: the acceptance case in i18n-plural-numerals.test.ts
    // asserts Arabic-Indic digits for `l11b.print.count` under the same preference. This pin
    // asserted Latin digits, which was the behaviour before that commit. The case is about the
    // plural template keeping its own path, not about which digits the locale writes.
    expect(t.t('k.count', { count: 2 })).toBe('٢ cards')
  })
})
