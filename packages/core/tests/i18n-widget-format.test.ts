/** Widget values in the reader's locale (DSG-305). */
import { describe, expect, it } from 'vitest'
import { formatWidgetCount, numberingSystemFor } from '../src/i18n/widget-format'

const cards = { one: 'card', two: 'cards', few: 'cards', many: 'cards', other: 'cards' }

describe('digits', () => {
  it('follows the preference, then the locale', () => {
    expect(numberingSystemFor('ar-EG', 'arabic')).toBe('arab')
    expect(numberingSystemFor('ar-EG', 'latin')).toBe('latn')
    expect(numberingSystemFor('ar-EG')).toBe('arab')
    expect(numberingSystemFor('en-US')).toBe('latn')
  })
})

describe('counts', () => {
  it('reads numbers with their unit, in the locale plural form', () => {
    expect(formatWidgetCount(1, cards, { locale: 'en-US', digits: 'latin' })).toBe('1 card')
    expect(formatWidgetCount(12, cards, { locale: 'en-US', digits: 'latin' })).toBe('12 cards')
    expect(formatWidgetCount(3, cards, { locale: 'ar-EG', digits: 'arabic' })).toMatch(
      /[\u0660-\u0669]/,
    )
  })
})
