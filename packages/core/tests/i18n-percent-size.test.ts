/**
 * @file packages/core/tests/i18n-percent-size.test.ts
 * @description Percentages and file sizes through the one number owner (spec 16.30 TZN-005).
 *
 * The cases cover the two derived formats the entry asks for, on top of the existing formatNumber: a
 * percentage rounds to a whole by default and takes digits when asked, a size is megabytes with one
 * decimal, and the locale's marks and the numeral preference still come from the owner.
 */

import { describe, expect, it } from 'vitest'
import { formatFileSize, formatNumber, formatPercent, formatSize } from '../src/i18n'

const MB = 1024 * 1024

describe('TZN-005 numbers and units', () => {
  it('rounds a percentage to a whole number by default', () => {
    expect(formatPercent(0.256, 'en')).toBe('26%')
    expect(formatPercent(0.5, 'en')).toBe('50%')
    expect(formatPercent(0, 'en')).toBe('0%')
  })

  it('takes the digits the caller asks for', () => {
    expect(formatPercent(0.256, 'en', { fractionDigits: 1 })).toBe('25.6%')
    expect(formatPercent(0.2564, 'en', { fractionDigits: 2 })).toBe('25.64%')
  })

  it('survives a broken number instead of printing NaN', () => {
    expect(formatPercent(Number.NaN, 'en')).toBe('0%')
  })

  it('formats a size with stepping units in the reader digits', () => {
    expect(formatSize(512, 'en')).toBe('512 B')
    expect(formatSize(1536, 'en')).toBe('1.5 KB')
    expect(formatSize(3 * MB, 'en')).toBe('3 MB')
    expect(formatSize(1536, 'ar')).toBe('١٫٥ KB')
    expect(formatSize(1536, 'ar')).not.toMatch(/[0-9]/)
    expect(formatSize(1536, 'ar', 'latn')).toBe('1.5 KB')
    expect(formatSize(Number.NaN, 'en')).toBe('0 B')
  })

  it('formats a size in megabytes with one decimal', () => {
    expect(formatFileSize(0, 'en')).toBe('0.0 MB')
    expect(formatFileSize(1024, 'en')).toBe('0.0 MB')
    expect(formatFileSize(1.5 * MB, 'en')).toBe('1.5 MB')
    expect(formatFileSize(-5, 'en')).toBe('0.0 MB')
  })

  it('keeps a percent one unit inside Arabic text', () => {
    // 'auto' is the default state, and since ff6c96a9f it gives an Arabic reader Arabic-Indic digits.
    // The sign that comes with them is the Arabic ٪, written straight after the number, so the whole
    // value is one Arabic run: there is nothing for the bidi algorithm to reorder and no isolate to
    // add. An explicit 'arab' is the same string, and the sign sits to the left of the digits in an
    // RTL line - after the number in reading order, which is what CLDR's ar pattern says.
    expect(formatPercent(0.41, 'ar')).toBe('٤١٪؜')
    expect(formatPercent(0.41, 'ar')).toBe(formatPercent(0.41, 'ar', undefined, 'arab'))
    expect(formatPercent(0.41, 'ar')).not.toContain('\u2068')
    // The isolate is for the other case: a Latin number and a Latin sign dropped into Arabic text.
    expect(formatPercent(0.41, 'en')).toBe('41%')
    expect(formatPercent(0.41, 'ar', undefined, 'latn')).toMatch(/^\u2068[^\u2069]*%[^\u2069]*\u2069$/)
  })

  it('keeps the locale marks and the numeral preference from the number owner', () => {
    expect(formatNumber(1234.5, 'en', { minimumFractionDigits: 1 })).toBe('1,234.5')
    expect(formatPercent(0.25, 'ar')).toBe('٢٥٪؜')
    expect(formatFileSize(MB, 'ar')).toContain('MB')
  })
})
