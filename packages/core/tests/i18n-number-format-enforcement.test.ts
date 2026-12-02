/**
 * FMT-001 (one number formatting entry point) and FMT-002 (compact forms from
 * CLDR data) at the enforcement layer: the invalid-value dash, the style
 * options every surface goes through, and the Arabic compact forms that make
 * string concatenation wrong.
 *
 * The spec's FMT-002 acceptance line asks for "1, 3, 11 and 1000000 ... long
 * forms in ar". CLDR has no unit for 1, 3 or 11 (they are bare numerals, and
 * "11 ألف" is the short-form 11000 case), so this file locks what CLDR
 * actually returns and keeps the intent: the unit comes from Intl, inflected
 * by plural category, and never from joining a number to a noun.
 */
import { describe, expect, it } from 'vitest'
import {
  INVALID_NUMBER_DASH,
  formatCompact,
  formatCompactLong,
  formatMinutes,
  formatNumber,
  localeNumberingSystem,
} from '../src/i18n/index'

/** Intl may use a no-break space between the number and the unit. */
const spaced = (s: string) => s.replace(/\s/g, ' ')

describe('invalid numbers (FMT-001 rule 4)', () => {
  it('renders NaN and Infinity as a dash, never as an English token', () => {
    expect(formatNumber(Number.NaN, 'en')).toBe(INVALID_NUMBER_DASH)
    expect(formatNumber(Number.POSITIVE_INFINITY, 'ar')).toBe(INVALID_NUMBER_DASH)
    expect(formatNumber(Number.NEGATIVE_INFINITY, 'ar', undefined, 'arab')).toBe(
      INVALID_NUMBER_DASH,
    )
  })

  it('keeps the dash through the minutes formatter', () => {
    expect(formatMinutes(Number.NaN, 'en')).toBe(INVALID_NUMBER_DASH)
    expect(formatMinutes(Number.POSITIVE_INFINITY, 'ar')).toBe(INVALID_NUMBER_DASH)
  })

  it('still formats ordinary numbers, including zero', () => {
    expect(formatNumber(0, 'en')).toBe('0')
    expect(formatNumber(-12.5, 'en', { maximumFractionDigits: 1 })).toBe('-12.5')
  })
})

describe('one entry point for every style (FMT-001 rule 1)', () => {
  it('formats percent, currency and decimal through the same function', () => {
    expect(formatNumber(0.42, 'en', { style: 'percent', maximumFractionDigits: 0 })).toBe('42%')
    expect(formatNumber(1234.5, 'en', { style: 'currency', currency: 'EGP' })).toContain('1,234.50')
    expect(formatNumber(1234.5, 'ar', { style: 'currency', currency: 'EGP' })).toContain('ج.م.')
    expect(formatNumber(1234.5, 'ar', { maximumFractionDigits: 1 })).toBe('1,234.5')
  })

  it('applies the numeral setting inside every style', () => {
    expect(formatNumber(0.42, 'ar', { style: 'percent', maximumFractionDigits: 0 }, 'arab')).toBe(
      '٤٢٪؜',
    )
    expect(formatNumber(1234.5, 'ar', undefined, 'arab')).toBe('١٬٢٣٤٫٥')
  })
})

describe('locale digits (LAN-006)', () => {
  it('reports the numbering system CLDR gives a locale when nobody chose one', () => {
    expect(localeNumberingSystem('ar')).toBe('latn')
    expect(localeNumberingSystem('ar-EG')).toBe('arab')
    expect(localeNumberingSystem('en')).toBe('latn')
    expect(localeNumberingSystem('not-a-locale')).toBe('latn')
  })

  it('keeps a locale its own digits through the shared formatter', () => {
    expect(formatNumber(65, 'ar-EG', { useGrouping: false }, localeNumberingSystem('ar-EG'))).toBe(
      '٦٥',
    )
  })
})

describe('compact forms (FMT-002)', () => {
  it('takes the Arabic unit from CLDR, inflected by plural category', () => {
    expect(spaced(formatCompactLong(1000, 'ar'))).toBe('1 ألف')
    expect(spaced(formatCompactLong(3000, 'ar'))).toBe('3 آلاف')
    expect(spaced(formatCompactLong(3000000, 'ar'))).toBe('3 ملايين')
    expect(spaced(formatCompactLong(11000, 'ar'))).toBe('11 ألف')
  })

  it('leaves 1, 3 and 11 as bare numerals, because CLDR has no unit for them', () => {
    for (const v of [1, 3, 11]) {
      expect(spaced(formatCompactLong(v, 'ar'))).toBe(String(v))
      expect(spaced(formatCompact(v, 'ar'))).toBe(String(v))
    }
  })

  it('keeps the short and long registers distinct', () => {
    expect(spaced(formatCompact(1500000, 'ar'))).toBe('1.5 مليون')
    expect(spaced(formatCompactLong(1500000, 'ar'))).toBe('1.5 مليون')
    expect(spaced(formatCompactLong(3000, 'en'))).toBe('3 thousand')
    expect(spaced(formatCompact(3000, 'en'))).toBe('3K')
  })

  it('follows the numeral setting in the long register too', () => {
    expect(spaced(formatCompactLong(3000, 'ar', 'arab'))).toBe('٣ آلاف')
    expect(spaced(formatCompactLong(1500000, 'en', 'arab'))).toContain('١٫٥')
  })
})
