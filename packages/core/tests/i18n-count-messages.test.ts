import { describe, expect, it } from 'vitest'
import { CATALOGS, formatMessage, validateMessage } from '../src/i18n/index'

/**
 * The keys converted in this PR from one fixed Arabic form to a plural block.
 * The six CLDR categories are the test: zero, one, two, few, many, other, not
 * just 3 and 11.
 */
const KEYS = [
  'database.bulk.counts',
  'database.calendar.more',
  'database.calendar.truncated',
  'database.chart.otherDetails',
  'database.grid.issues',
  'database.grid.rowsAdded',
  'database.mapping.mapped',
  'database.timeline.truncated',
  'database.transfer.undoEdited',
]

const render = (key: string, count: number) =>
  formatMessage(CATALOGS.ar[key]!, { count, hidden: 4, minutes: 5, refused: 2, pages: 3 }, 'ar')

describe('Arabic count messages', () => {
  it('carries all six categories in every converted key', () => {
    for (const key of KEYS) expect(validateMessage('ar', CATALOGS.ar[key]!)).toEqual([])
  })

  it('renders a distinct form for each category', () => {
    for (const key of KEYS) {
      const forms = [0, 1, 2, 3, 11, 100].map((n) => render(key, n))
      // few and many can share a sentence in a phrase without a counted noun;
      // every other pair must differ.
      expect(new Set(forms).size).toBeGreaterThanOrEqual(5)
    }
  })

  it('uses the dual, the paucity plural and the accusative singular where Arabic wants them', () => {
    expect(render('database.mapping.mapped', 1)).toBe('عمود واحد مربوط')
    expect(render('database.mapping.mapped', 2)).toBe('عمودان مربوطان')
    expect(render('database.mapping.mapped', 3)).toBe('3 أعمدة مربوطة')
    expect(render('database.mapping.mapped', 11)).toBe('11 عمودًا مربوطًا')
    expect(render('database.mapping.mapped', 100)).toBe('100 عمود مربوط')
    expect(render('database.grid.rowsAdded', 0)).toBe('لم تُضف أي صفوف.')
    expect(render('database.grid.rowsAdded', 1)).toBe('أُضيف صف واحد.')
    expect(render('database.grid.rowsAdded', 3)).toBe('أُضيفت 3 صفوف.')
    expect(render('database.bulk.counts', 2)).toBe('صفان محددان (4 خارج النافذة الحالية)')
    expect(render('database.chart.otherDetails', 1)).toBe('تحتوي أخرى على مجموعة واحدة')
    expect(render('database.chart.otherDetails', 2)).toBe('تحتوي أخرى على مجموعتين')
  })

  it('English no longer reads "1 groups"', () => {
    expect(formatMessage(CATALOGS.en['database.chart.otherDetails']!, { count: 1 }, 'en')).toBe(
      'Other contains 1 group',
    )
    expect(formatMessage(CATALOGS.en['database.chart.otherDetails']!, { count: 4 }, 'en')).toBe(
      'Other contains 4 groups',
    )
  })
})
