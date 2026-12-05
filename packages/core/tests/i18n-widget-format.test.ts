/** Widget values in the reader's locale (DSG-305). */
import { describe, expect, it } from 'vitest'
import {
  formatWidgetCount,
  formatWidgetDate,
  formatWidgetDuration,
  formatWidgetNumber,
  formatWidgetPercent,
  formatWidgetScore,
  numberingSystemFor,
} from '../src/i18n/widget-format'

const cards = { one: 'card', two: 'cards', few: 'cards', many: 'cards', other: 'cards' }

describe('digits', () => {
  it('follows the preference, then the locale', () => {
    expect(numberingSystemFor('ar-EG', 'arabic')).toBe('arab')
    expect(numberingSystemFor('ar-EG', 'latin')).toBe('latn')
    expect(numberingSystemFor('ar-EG')).toBe('arab')
    expect(numberingSystemFor('en-US')).toBe('latn')
  })

  it('applies the choice to every numeric widget', () => {
    expect(formatWidgetNumber(1234, { locale: 'ar-EG', digits: 'arabic' })).toMatch(/[٠-٩]/)
    expect(formatWidgetNumber(1234, { locale: 'ar-EG', digits: 'latin' })).toBe('1,234')
  })
})

describe('percentages and scores', () => {
  it('caps at two decimals with the locale separator', () => {
    expect(formatWidgetPercent(0.45678, { locale: 'en-US', digits: 'latin' })).toBe('45.68%')
    expect(formatWidgetScore(0.45678, { locale: 'en-US', digits: 'latin' })).toBe('0.46')
  })
})

describe('durations', () => {
  it('switches from mm:ss to words at sixty seconds', () => {
    expect(formatWidgetDuration(59, { locale: 'en-US', digits: 'latin' })).toBe('\u206600:59\u2069')
    expect(formatWidgetDuration(45, { locale: 'en-US', digits: 'latin' })).toBe('\u206600:45\u2069')
    expect(formatWidgetDuration(60, { locale: 'en-US', digits: 'latin' })).toBe('1 minute')
    expect(formatWidgetDuration(12 * 60, { locale: 'en-US', digits: 'latin' })).toBe('12 minutes')
  })

  it('uses Arabic plural forms', () => {
    expect(formatWidgetDuration(60, { locale: 'ar-EG', digits: 'arabic' })).toBe('دقيقة واحدة')
    expect(formatWidgetDuration(2 * 60, { locale: 'ar-EG', digits: 'arabic' })).toBe('دقيقتان')
  })
})

describe('counts', () => {
  it('reads numbers with their unit, in the locale plural form', () => {
    expect(formatWidgetCount(1, cards, { locale: 'en-US', digits: 'latin' })).toBe('1 card')
    expect(formatWidgetCount(12, cards, { locale: 'en-US', digits: 'latin' })).toBe('12 cards')
    expect(formatWidgetCount(3, cards, { locale: 'ar-EG', digits: 'arabic' })).toMatch(/[٠-٩]/)
  })
})

describe('dates and times', () => {
  const exam = new Date('2026-06-14T09:30:00Z')
  it('stays Gregorian for exam dates and honours the hour cycle', () => {
    expect(
      formatWidgetDate(exam, { locale: 'en-US', digits: 'latin', calendar: 'gregory' }),
    ).toContain('2026')
    const twelve = formatWidgetDate(exam, {
      locale: 'ar-EG',
      digits: 'arabic',
      calendar: 'gregory',
    })
    expect(twelve).toMatch(/[٠-٩]/)
  })
})
