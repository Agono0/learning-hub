import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'

/** The catalog wraps every interpolated value in FSI/PDI for Arabic (src/i18n/isolate.ts); these cases assert the wrapped form. */
const iso = (value: string | number) => `\u2068${value}\u2069`

/**
 * Two strings that used to be written into JSX in English (RTL audit): the result range under a
 * database grid and the minutes beside a hand-marks plan block. Each is one catalog key with the
 * numbers as placeholders, read through the same translator the screens use. Digits stay Latin:
 * the translator interpolates numbers as written, and these cases pin that.
 */
const range = (locale: string, total: number, shown = Math.min(total, 100)) =>
  createTranslator(locale).t('database.workspace.rowRange', {
    from: total ? 1 : 0,
    to: shown,
    total,
  })

describe('database.workspace.rowRange', () => {
  it('reads as one English sentence with a singular and a plural noun', () => {
    expect(range('en', 250)).toBe('1 to 100 of 250 rows')
    expect(range('en', 1)).toBe('1 to 1 of 1 row')
    expect(range('en', 0)).toBe('0 to 0 of 0 rows')
  })

  it.each([
    [0, `${iso(0)} إلى ${iso(0)} من أصل صفر صفوف`],
    [1, `${iso(1)} إلى ${iso(1)} من أصل صف واحد`],
    [2, `${iso(1)} إلى ${iso(2)} من أصل صفين`],
    [3, `${iso(1)} إلى ${iso(3)} من أصل ${iso(3)} صفوف`],
    [11, `${iso(1)} إلى ${iso(11)} من أصل ${iso(11)} صفًا`],
    [250, `${iso(1)} إلى ${iso(100)} من أصل ${iso(250)} صفًا`],
  ])('takes the Arabic plural form for a total of %i, with Latin digits', (total, expected) => {
    expect(range('ar', total)).toBe(expected)
  })

  it('has no leftover English connector words in Arabic', () => {
    expect(range('ar', 250)).not.toMatch(/\b(to|of|rows?)\b/)
  })
})

describe('a14.hand.plan.blockMinutes', () => {
  it('reads as the short English unit and as the Arabic word', () => {
    expect(createTranslator('en').t('a14.hand.plan.blockMinutes', { minutes: 45 })).toBe('45 min')
    const ar = createTranslator('ar').t('a14.hand.plan.blockMinutes', { minutes: 45 })
    expect(ar).toBe(`${iso(45)} دقيقة`)
    expect(ar).not.toMatch(/min/)
  })
})
