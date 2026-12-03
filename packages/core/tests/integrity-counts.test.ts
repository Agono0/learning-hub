import { describe, expect, it } from 'vitest'

import {
  COUNT_MISMATCH_S2_RATIO,
  COUNT_PAIRS,
  checkCountPair,
  countReport,
} from '../src/integrity/counts'

describe('REL-1002 counts that must agree', () => {
  it('lists the four pairs with an owner each', () => {
    expect(COUNT_PAIRS.map((pair) => pair.key)).toEqual([
      'deck-card-count',
      'course-lesson-count',
      'learner-completed',
      'certificate-completion',
    ])
    expect(COUNT_PAIRS.every((pair) => pair.owner.length > 0)).toBe(true)
  })

  it('reports both numbers and the ids, and nothing when they agree', () => {
    const finding = checkCountPair({
      key: 'deck-card-count',
      leftCount: 10,
      rightCount: 8,
      totalRows: 10_000,
      sampleIds: ['d1', 'd2'],
    })
    expect(finding).toMatchObject({ leftCount: 10, rightCount: 8, difference: 2 })
    expect(finding?.sampleIds).toEqual(['d1', 'd2'])
    expect(
      checkCountPair({ key: 'deck-card-count', leftCount: 8, rightCount: 8, totalRows: 10 }),
    ).toBeNull()
  })

  it('uses one threshold for the severity', () => {
    expect(COUNT_MISMATCH_S2_RATIO).toBe(0.001)
    const small = checkCountPair({
      key: 'deck-card-count',
      leftCount: 1,
      rightCount: 0,
      totalRows: 10_000,
    })
    expect(small?.severity).toBe('ticket')
    const large = checkCountPair({
      key: 'deck-card-count',
      leftCount: 5,
      rightCount: 0,
      totalRows: 1000,
    })
    expect(large?.severity).toBe('S2')
  })

  it('treats a certificate without its completion as an S2 at any size', () => {
    const finding = checkCountPair({
      key: 'certificate-completion',
      leftCount: 1,
      rightCount: 0,
      totalRows: 1_000_000,
    })
    expect(finding?.severity).toBe('S2')
  })

  it('reports no ownerless finding', () => {
    const finding = checkCountPair({
      key: 'learner-completed',
      leftCount: 3,
      rightCount: 1,
      totalRows: 10,
    })
    expect(countReport([finding!]).ownerless).toEqual([])
  })

  it('ignores a pair it does not know', () => {
    expect(
      checkCountPair({ key: 'not-a-pair', leftCount: 1, rightCount: 0, totalRows: 10 }),
    ).toBeNull()
  })
})
