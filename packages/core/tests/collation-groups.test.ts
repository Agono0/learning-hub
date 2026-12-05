/**
 * @file packages/core/tests/collation-groups.test.ts
 * @description Mixed lists grouped by script (spec 16.30 TZN-007 rule 3).
 *
 * The cases cover the grouping rule on top of the existing collation owner: which script a string is
 * written in, that the reader's own script comes first, that names inside a group still follow the
 * locale's rules, and that a sort is stable.
 */

import { describe, expect, it } from 'vitest'
import {
  compareMixed,
  compareText,
  scriptGroup,
  scriptOrder,
  sortMixedByText,
} from '../src/i18n/collation'

describe('TZN-007 script grouping', () => {
  it('reads the script a string is written in', () => {
    expect(scriptGroup('Cairo')).toBe('latin')
    expect(scriptGroup('القاهرة')).toBe('arabic')
    expect(scriptGroup('2026')).toBe('other')
    expect(scriptGroup('')).toBe('other')
  })

  it('puts the reader own script first', () => {
    expect(scriptOrder('en')).toEqual(['latin', 'arabic', 'other'])
    expect(scriptOrder('ar-EG')).toEqual(['arabic', 'latin', 'other'])
  })

  it('groups a mixed list by script, and orders inside a group by locale', () => {
    const names = ['Zagazig', 'الإسكندرية', 'Alexandria', 'القاهرة', '2026']
    expect(sortMixedByText(names, (name) => name, 'en')).toEqual([
      'Alexandria',
      'Zagazig',
      'الإسكندرية',
      'القاهرة',
      '2026',
    ])
    expect(sortMixedByText(names, (name) => name, 'ar')).toEqual([
      'الإسكندرية',
      'القاهرة',
      'Alexandria',
      'Zagazig',
      '2026',
    ])
  })

  it('keeps the locale rules inside a group, including case and numbers', () => {
    expect(compareMixed('alexandria', 'Alexandria', 'en')).toBe(0)
    expect(compareMixed('item 2', 'item 10', 'en')).toBeLessThan(0)
    expect(compareText('item 2', 'item 10', 'en')).toBeLessThan(0)
  })

  it('is stable for equal text', () => {
    const rows = [
      { id: 1, name: 'same' },
      { id: 2, name: 'same' },
    ]
    expect(sortMixedByText(rows, (row) => row.name, 'en').map((row) => row.id)).toEqual([1, 2])
  })
})
