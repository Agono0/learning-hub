/**
 * Duplicate detection for an import (spec 17.70, IRS-001 rule 2).
 *
 * The cases that matter: identical cards are found, a different key order or tag order still counts as
 * the same card, a near match does not, and the cap reports itself as a cap.
 */
import { describe, it, expect } from 'vitest'
import {
  MAX_DUPLICATE_REPORTS,
  cardFingerprint,
  describeDuplicates,
  findDuplicates,
} from '../src/import/duplicates'

const basic = (front: string) => ({
  type: 'basic',
  content: { front, back: 'answer' },
  tags: ['biology'],
})

describe('cardFingerprint', () => {
  it('ignores key order in the content', () => {
    expect(cardFingerprint({ type: 'basic', content: { a: 1, b: 2 }, tags: [] })).toBe(
      cardFingerprint({ type: 'basic', content: { b: 2, a: 1 }, tags: [] }),
    )
  })

  it('ignores tag order but not tag content', () => {
    expect(cardFingerprint({ type: 'basic', content: {}, tags: ['x', 'y'] })).toBe(
      cardFingerprint({ type: 'basic', content: {}, tags: ['y', 'x'] }),
    )
    expect(cardFingerprint({ type: 'basic', content: {}, tags: ['x'] })).not.toBe(
      cardFingerprint({ type: 'basic', content: {}, tags: ['z'] }),
    )
  })

  it('treats the same content in a different card type as different', () => {
    expect(cardFingerprint({ type: 'basic', content: { a: 1 }, tags: [] })).not.toBe(
      cardFingerprint({ type: 'cloze', content: { a: 1 }, tags: [] }),
    )
  })

  it('does not confuse nested values that flatten to the same text', () => {
    expect(cardFingerprint({ type: 'basic', content: { a: ['1,2'] }, tags: [] })).not.toBe(
      cardFingerprint({ type: 'basic', content: { a: ['1', '2'] }, tags: [] }),
    )
  })
})

describe('findDuplicates', () => {
  it('reports the later copy with the position of the first', () => {
    const result = findDuplicates([basic('one'), basic('two'), basic('one')])
    expect(result.total).toBe(1)
    expect(result.reports).toEqual([{ index: 3, firstIndex: 1 }])
    expect(result.truncated).toBe(false)
  })

  it('counts every repeat, not only the first of a run', () => {
    const result = findDuplicates([basic('same'), basic('same'), basic('same')])
    expect(result.total).toBe(2)
    expect(result.reports).toEqual([
      { index: 2, firstIndex: 1 },
      { index: 3, firstIndex: 1 },
    ])
  })

  it('reports nothing for a file with no repeats', () => {
    const result = findDuplicates([basic('one'), basic('two')])
    expect(result).toEqual({ reports: [], truncated: false, total: 0 })
  })

  it('caps the reports and says so', () => {
    const cards = Array.from({ length: MAX_DUPLICATE_REPORTS + 5 }, () => basic('same'))
    const result = findDuplicates(cards)
    expect(result.reports).toHaveLength(MAX_DUPLICATE_REPORTS)
    expect(result.total).toBe(MAX_DUPLICATE_REPORTS + 4)
    expect(result.truncated).toBe(true)
  })

  it('does not mutate the cards it reads', () => {
    const cards = [basic('one'), basic('one')]
    const before = JSON.stringify(cards)
    findDuplicates(cards)
    expect(JSON.stringify(cards)).toBe(before)
  })
})

describe('describeDuplicates', () => {
  it('is null when nothing repeats', () => {
    expect(describeDuplicates({ reports: [], truncated: false, total: 0 })).toBeNull()
  })

  it('uses the singular for one card and names the first repeat', () => {
    expect(
      describeDuplicates({ reports: [{ index: 4, firstIndex: 2 }], truncated: false, total: 1 }),
    ).toBe('1 card repeats an earlier card (card 4 repeats card 2)')
  })

  it('uses the plural and still names the first repeat when it truncates', () => {
    expect(
      describeDuplicates({ reports: [{ index: 9, firstIndex: 3 }], truncated: true, total: 12 }),
    ).toBe('12 cards repeat an earlier card (card 9 repeats card 3)')
  })
})
