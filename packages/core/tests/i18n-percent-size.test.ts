/**
 * @file packages/core/tests/i18n-percent-size.test.ts
 * @description Percentages and file sizes through the one number owner (spec 16.30 TZN-005).
 *
 * The cases cover the two derived formats the entry asks for, on top of the existing formatNumber: a
 * percentage rounds to a whole by default and takes digits when asked, a size is megabytes with one
 * decimal, and the locale's marks and the numeral preference still come from the owner.
 */

import { describe, expect, it } from 'vitest'
import { formatFileSize, formatNumber, formatPercent } from '../src/i18n'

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

  it('formats a size in megabytes with one decimal', () => {
    expect(formatFileSize(0, 'en')).toBe('0.0 MB')
    expect(formatFileSize(1024, 'en')).toBe('0.0 MB')
    expect(formatFileSize(1.5 * MB, 'en')).toBe('1.5 MB')
    expect(formatFileSize(-5, 'en')).toBe('0.0 MB')
  })

  it('keeps a percent one unit inside Arabic text', () => {
    // The isolate is what a caller gets: the formatted percent is one run, so the sign cannot
    // drift away from its number in whatever sentence it is dropped into.
    expect(formatPercent(0.41, 'ar')).toMatch(/^\u2068[^\u2069]*%[^\u2069]*\u2069$/)
    expect(formatPercent(0.41, 'en')).toBe('41%')
    // Arabic-Indic digits already carry their own mark, so they are left alone.
    expect(formatPercent(0.41, 'ar', undefined, 'arab')).not.toContain('\u2068')
  })

  it('keeps the locale marks and the numeral preference from the number owner', () => {
    expect(formatNumber(1234.5, 'en', { minimumFractionDigits: 1 })).toBe('1,234.5')
    expect(formatPercent(0.25, 'ar')).toContain('%')
    expect(formatFileSize(MB, 'ar')).toContain('MB')
  })
})
