import { describe, expect, it } from 'vitest'
import { CATALOGS, formatMessage, validateMessage } from '../src/i18n/index'

/**
 * The keys converted in this PR from one fixed Arabic form to a plural block.
 * The six CLDR categories are the test: zero, one, two, few, many, other, not
 * just 3 and 11.
 */
const KEYS = [
  'database.calendar.more',
  'database.calendar.truncated',
  'database.chart.otherDetails',
  'database.grid.issues',
  'database.grid.rowsAdded',
  'database.mapping.mapped',
  'database.timeline.truncated',
  'database.transfer.undoEdited',
  'graph.common.neighbours.count',
  'graph.common.tags.count',
  'graph.filter.matched-nothing',
  'graph.groups.legend-count',
  'graph.history.speed-days',
  'graph.local.degree',
  'graph.local.group-count',
  'graph.local.hidden-neighbors',
  'graph.path.alternatives',
  'graph.path.steps',
  'health.clean.body',
  'health.groups.share',
  'health.marks',
  'health.skipped',
  'health.summary',
]

const render = (key: string, count: number) =>
  formatMessage(
    CATALOGS.ar[key]!,
    { count, n: count, name: 'x', hidden: 4, minutes: 5, refused: 2, pages: 3 },
    'ar',
  )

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
    expect(render('database.mapping.mapped', 3)).toBe('٣ أعمدة مربوطة')
    expect(render('database.mapping.mapped', 11)).toBe('١١ عمودًا مربوطًا')
    expect(render('database.mapping.mapped', 100)).toBe('١٠٠ عمود مربوط')
    expect(render('database.grid.rowsAdded', 0)).toBe('لم تُضف أي صفوف.')
    expect(render('database.grid.rowsAdded', 1)).toBe('أُضيف صف واحد.')
    expect(render('database.grid.rowsAdded', 3)).toBe('أُضيفت ٣ صفوف.')
    expect(render('database.chart.otherDetails', 1)).toBe('تحتوي أخرى على مجموعة واحدة')
    expect(render('database.chart.otherDetails', 2)).toBe('تحتوي أخرى على مجموعتين')
    expect(render('graph.local.degree', 1)).toBe('رابط واحد')
    expect(render('graph.local.degree', 2)).toBe('رابطان')
    expect(render('graph.local.degree', 11)).toBe('١١ رابطًا')
    expect(render('health.summary', 2)).toBe('أمران للنظر فيهما')
    expect(render('graph.local.group-count', 3)).toBe('x: ٣ ملاحظات')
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
