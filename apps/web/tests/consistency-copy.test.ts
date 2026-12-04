import { describe, expect, it } from 'vitest'
import { formatMessage, validateMessage } from '@learning-hub/core/i18n/index'
import { en as consistencyEn } from '@learning-hub/core/i18n/catalogs/lanes/l11b-consistency'
import { ar as consistencyAr } from '@learning-hub/core/i18n/catalogs/lanes/l11b-consistency.ar'

const CONSISTENCY_COPY = { en: consistencyEn, ar: consistencyAr }

/**
 * The consistency screen puts a count next to a noun in five places. Arabic has
 * six plural categories, so a template that joins a number to a word reads wrong
 * for most counts, and a template that takes a pre-formatted numeral as its
 * plural input silently loses the category (Number() on Arabic-Indic digits is
 * NaN, and the fallback prints the placeholder). These tests hold both ends:
 * every Arabic template is a valid six-category message, and every count renders
 * a real Arabic form with no placeholder left behind.
 */

const COUNTED = ['consistency.current', 'consistency.standing.counted', 'consistency.source.days']
const RECONCILE = ['consistency.reconcile.recordAhead', 'consistency.reconcile.historyAhead']

/** Counts that land in every Arabic category: zero, one, two, few, many, other. */
const COUNTS = [0, 1, 2, 3, 11, 100]

function paramsFor(n: number): Record<string, string | number> {
  return {
    n,
    days: n,
    digits: formatMessage('{n}', { n }, 'en').replace('{n}', String(n)),
    history: n,
    historyDigits: String(n),
    recorded: String(n),
    from: '2026-09-01',
    to: '2026-12-01',
  }
}

describe('consistency copy — Arabic plurals', () => {
  for (const key of [...COUNTED, ...RECONCILE, 'consistency.window']) {
    it(`${key} is a valid Arabic message with all six categories`, () => {
      const template = CONSISTENCY_COPY.ar![key]!
      expect(template, `missing ar ${key}`).toBeTruthy()
      expect(validateMessage('ar', template)).toEqual([])
    })
  }

  it('renders a distinct form for one, two, few and many days', () => {
    const template = CONSISTENCY_COPY.ar!['consistency.source.days']!
    const one = formatMessage(template, paramsFor(1), 'ar')
    const two = formatMessage(template, paramsFor(2), 'ar')
    const few = formatMessage(template, paramsFor(3), 'ar')
    const many = formatMessage(template, paramsFor(11), 'ar')
    expect(one).toContain('يوم واحد')
    expect(two).toContain('يومان')
    expect(few).toContain('أيام')
    expect(many).toContain('يومًا')
    expect(new Set([one, two, few, many]).size).toBe(4)
  })

  it('leaves no placeholder in any count string, for any count', () => {
    for (const locale of ['en', 'ar'] as const) {
      for (const key of [...COUNTED, ...RECONCILE, 'consistency.window']) {
        for (const n of COUNTS) {
          const rendered = formatMessage(CONSISTENCY_COPY[locale]![key]!, paramsFor(n), locale)
          expect(rendered, `${locale} ${key} n=${n}`).not.toMatch(/[{}]/)
          expect(rendered, `${locale} ${key} n=${n}`).not.toContain('NaN')
          expect(rendered.length, `${locale} ${key} n=${n}`).toBeGreaterThan(0)
        }
      }
    }
  })

  it('still renders the English forms', () => {
    const template = CONSISTENCY_COPY.en!['consistency.standing.counted']!
    expect(formatMessage(template, paramsFor(1), 'en')).toContain('1 day in a row')
    expect(formatMessage(template, paramsFor(4), 'en')).toContain('4 days in a row')
  })

  it('has the same keys in both locales', () => {
    expect(Object.keys(CONSISTENCY_COPY.ar!).sort()).toEqual(
      Object.keys(CONSISTENCY_COPY.en!).sort(),
    )
  })
})
