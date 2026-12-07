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

/**
 * The nine keys that render a bare duration beside a label - a study timer's set minutes, a day's
 * total, a path step's estimate. They all held the same fixed Arabic value ("{minutes} دقيقة"),
 * which is right for 11 to 99 and wrong for every other count, including 1, 2 and 3. Each now
 * selects on the count, and these cases pin all six categories for all nine, so a value that quietly
 * reverts to the fixed form fails here rather than shipping.
 *
 * `two` is «دقيقتان» because every one of the nine stands as a bare count next to a label. The dual
 * loses its ن only when something governs it - `exam.resume.timeLeft` follows «متبقي» and keeps
 * «دقيقتين» - so a block copied between the two shapes is wrong in exactly one number.
 */
const MINUTE_KEYS = [
  'a14.hand.plan.blockMinutes',
  'c4.scene.dayTotals.row',
  'focWeek.pvd.minutes',
  'template.widget.studyTimer.minutes',
  'planner.day.blocksMinutes',
  'path.effort',
  'exam.profiles.minutes',
  's54.flowstate.minutes.value',
  'widgets.preview.minutes',
]

describe.each(MINUTE_KEYS)('%s', (key) => {
  const minutes = (locale: string, n: number) => createTranslator(locale).t(key, { minutes: n })

  it.each([
    [0, 'صفر دقيقة'],
    [1, 'دقيقة واحدة'],
    [2, 'دقيقتان'],
    [3, `${iso(3)} دقائق`],
    [11, `${iso(11)} دقيقة`],
    [45, `${iso(45)} دقيقة`],
  ])('takes the Arabic form for %i', (n, expected) => {
    expect(minutes('ar', n)).toBe(expected)
  })

  it('keeps the short English unit, which does not inflect', () => {
    expect(minutes('en', 45)).toBe('45 min')
    expect(minutes('en', 1)).toBe('1 min')
  })

  it('has no English left in the Arabic value', () => {
    expect(minutes('ar', 45)).not.toMatch(/min|minutes/)
  })
})
