/**
 * A range is not a count (#3838). The Arabic catalog used to select a plural form on a range's high
 * end, so "1-2" rendered with the two-form noun. The owner's ruling is that a range does not take a
 * plural form at all: the noun stays singular after a range, and only a single count goes through
 * the plural message.
 */
import { describe, expect, it } from 'vitest'

import { formatMessage } from '../src/i18n/plural'
import { ar } from '../src/i18n/catalogs/lanes/l8-platform-a11y.ar'
import { en } from '../src/i18n/catalogs/lanes/l8-platform-a11y'

describe('exam.profiles question counts', () => {
  it('renders the singular noun after a range in Arabic', () => {
    // Digits are the caller's: the screen passes them through `formatNumber`, so the message is
    // digit-agnostic and the range keeps the app's numeral preference.
    expect(formatMessage(ar['exam.profiles.questionsRange'], { min: '١', max: '٢' }, 'ar')).toBe(
      '١-٢ سؤال',
    )
  })

  it('still renders a single count through the plural message in Arabic', () => {
    expect(formatMessage(ar['exam.profiles.questions'], { count: 2 }, 'ar')).toBe('سؤالان')
    expect(formatMessage(ar['exam.profiles.questions'], { count: 5 }, 'ar')).toBe('٥ أسئلة')
  })

  it('renders a range in English', () => {
    expect(formatMessage(en['exam.profiles.questionsRange'], { min: 1, max: 2 }, 'en')).toBe(
      '1-2 questions',
    )
  })
})
