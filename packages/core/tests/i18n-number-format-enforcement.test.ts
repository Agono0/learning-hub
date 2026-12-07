/**
 * FMT-001 (one number formatting entry point) at the enforcement layer: the
 * invalid-value dash and the style options every surface goes through.
 *
 * The compact forms this file used to lock (FMT-002) had no call site and were
 * removed (#3729); the CLDR-compact assertions went with them.
 */
import { describe, expect, it } from 'vitest'
import {
  INVALID_NUMBER_DASH,
  formatMinutes,
  formatNumber,
  localeNumberingSystem,
} from '../src/i18n/index'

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
    expect(formatNumber(1234.5, 'ar', { maximumFractionDigits: 1 })).toBe('١٬٢٣٤٫٥')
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
