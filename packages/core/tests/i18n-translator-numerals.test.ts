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
describe('digits inside a translated string (DSG-2803 rule 4)', () => {
  it('writes a number exactly as before when the surface asked for no numeral preference', () => {
    expect(createTranslator('ar', catalogs).t('k.page', { page: 2, total: 4 })).toBe('صفحة 2 من 4')
  })

  it('writes what the app formatter writes, for the preference it is given', () => {
    for (const numerals of ['auto', 'latn', 'arab'] as const) {
      const t = createTranslator('ar', catalogs, { numerals })
      expect(t.t('k.page', { page: 2, total: 4 })).toBe(
        `صفحة ${formatNumber(2, 'ar', undefined, numerals)} من ${formatNumber(4, 'ar', undefined, numerals)}`,
      )
    }
  })

  it('reaches Arabic-Indic digits when the reader chose them', () => {
    const t = createTranslator('ar', catalogs, { numerals: 'arab' })
    expect(t.t('k.page', { page: 2, total: 4 })).toBe('صفحة ٢ من ٤')
  })

  it('keeps the digits the app has always shown for latn and auto', () => {
    for (const numerals of ['latn', 'auto'] as const) {
      const t = createTranslator('ar', catalogs, { numerals })
      expect(t.t('k.page', { page: 12, total: 40 })).toBe('صفحة 12 من 40')
    }
  })

  it('never rewrites a string param, so a name keeps its own digits', () => {
    const t = createTranslator('ar', catalogs, { numerals: 'arab' })
    expect(t.t('k.name', { name: 'Chapter 3' })).toBe('الاسم Chapter 3')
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
