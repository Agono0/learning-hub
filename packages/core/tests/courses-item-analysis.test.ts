/**
 * Question-level analysis of a course exam (spec LMS-052) from stored attempts, and the 10 attempt
 * floor the author's view uses (LMS-222 rule 2). A score is attributed to its item by position; an
 * attempt graded against another bank version is counted apart; an attempt with no bank behind it is
 * reported as unattributed rather than guessed at.
 */
import { describe, expect, it } from 'vitest'
import { itemAnalysis } from '../src/courses/item-analysis'
import { feedbackItemFigure, MIN_ATTEMPTS_FOR_FIGURE } from '../src/courses/feedback-insight'

const items = [{ key: 'q1' }, { key: 'q2' }, { key: 'q3' }]
const pin = { bankId: 7, bankVersion: 3 }

describe('item analysis from stored attempts (LMS-052)', () => {
  it('attributes each score to its item by position, and a part mark is not a full one', () => {
    const r = itemAnalysis({
      items,
      attempts: [{ results: [1, 0, 0.5], ...pin }],
      ...pin,
    })
    expect(r.counted).toBe(1)
    expect(r.otherVersion).toBe(0)
    expect(r.unattributed).toBe(0)
    expect(r.items).toEqual([
      { itemId: 'q1', attempts: 1, wrong: 0 },
      { itemId: 'q2', attempts: 1, wrong: 1 },
      { itemId: 'q3', attempts: 1, wrong: 1 },
    ])
  })

  it('keeps an item nobody answered at zero instead of dropping it', () => {
    const r = itemAnalysis({
      items,
      attempts: [{ results: [1], ...pin }],
      ...pin,
    })
    expect(r.items.map((i) => i.itemId)).toEqual(['q1', 'q2', 'q3'])
    expect(r.items[2]).toEqual({ itemId: 'q3', attempts: 0, wrong: 0 })
  })

  it('leaves out an attempt graded against another version, and says how many', () => {
    const r = itemAnalysis({
      items,
      attempts: [
        { results: [1, 1, 1], ...pin },
        { results: [0, 0, 0], bankId: 7, bankVersion: 2 },
        { results: [0, 0, 0], bankId: 9, bankVersion: 3 },
      ],
      ...pin,
    })
    expect(r.counted).toBe(1)
    expect(r.otherVersion).toBe(2)
    expect(r.items[0]).toEqual({ itemId: 'q1', attempts: 1, wrong: 0 })
  })

  it('reports an attempt with no bank as unattributed rather than by position', () => {
    const r = itemAnalysis({
      items,
      attempts: [{ results: [0, 0, 0], bankId: null, bankVersion: null }],
      ...pin,
    })
    expect(r.counted).toBe(0)
    expect(r.unattributed).toBe(1)
    expect(r.items.every((i) => i.attempts === 0)).toBe(true)
  })

  it('ignores a result with no item behind it', () => {
    const r = itemAnalysis({
      items,
      attempts: [{ results: [1, 1, 1, 0], ...pin }],
      ...pin,
    })
    expect(r.items.reduce((n, i) => n + i.attempts, 0)).toBe(3)
  })
})

describe('the 10 attempt floor (LMS-222 rule 2 and rule 8)', () => {
  it('says not enough data at 9 attempts and shows a figure at 10', () => {
    expect(MIN_ATTEMPTS_FOR_FIGURE).toBe(10)
    expect(feedbackItemFigure({ itemId: 'q1', attempts: 9, wrong: 5 })).toEqual({
      itemId: 'q1',
      attempts: 9,
      enough: false,
    })
    expect(feedbackItemFigure({ itemId: 'q1', attempts: 10, wrong: 5 })).toEqual({
      itemId: 'q1',
      attempts: 10,
      enough: true,
      wrongPercent: 50,
    })
  })
})
