import { describe, expect, it } from 'vitest'
import {
  ADMIN_MEMBER_FIELDS,
  FORBIDDEN_LEARNING_FIELDS,
  MIN_AGGREGATE_SIZE,
  OVERSIGHT_ANSWER,
  TOO_FEW_LABEL,
  aggregate,
  leaksLearningData,
  narrowAggregate,
  projectAdminMemberRow,
} from '../src/workspace/progress-boundary'

describe('the admin row carries administration, not learning (LPM-001)', () => {
  it('keeps only the whitelisted fields', () => {
    const row = projectAdminMemberRow({
      id: 'm1',
      displayName: 'Sam',
      email: 'sam@x.test',
      role: 'member',
      joinedAtMs: 1,
      state: 'active',
      reviews: 900,
      streakDays: 40,
      accuracy: 0.9,
    })
    expect(Object.keys(row).sort()).toEqual([...ADMIN_MEMBER_FIELDS].sort())
    expect(leaksLearningData(row)).toEqual([])
  })

  it('detects every forbidden learning field', () => {
    for (const field of FORBIDDEN_LEARNING_FIELDS) {
      expect(leaksLearningData({ [field]: 1 })).toContain(field)
    }
  })

  it('offers the constructive answer rather than the dashboard it refuses', () => {
    expect(OVERSIGHT_ANSWER).toContain('export their own progress')
  })
})

describe('aggregates only above the stated size (LPM-002)', () => {
  it('reports a value only at or above the threshold, and says the threshold', () => {
    const small = aggregate([1, 2, 3, 4])
    expect(small.ok).toBe(false)
    if (small.ok) return
    expect(small.label).toBe(TOO_FEW_LABEL)
    expect(small.thresholdStated).toContain(String(MIN_AGGREGATE_SIZE))

    const big = aggregate([1, 2, 3, 4, 6])
    expect(big.ok).toBe(true)
    if (!big.ok) return
    expect(big.value).toBe(3.2)
    expect(big.groupSize).toBe(5)
  })

  it('never narrows below the threshold, and never opens up from a too-few state', () => {
    const big = aggregate([1, 2, 3, 4, 5])
    const narrowed = narrowAggregate(big, 3)
    expect(narrowed.ok).toBe(false)
    if (narrowed.ok) return
    expect(narrowed.label).toBe(TOO_FEW_LABEL)
    const stillBig = narrowAggregate(big, 6)
    expect(stillBig).toEqual(big)
    const tooFew = aggregate([1, 2])
    expect(narrowAggregate(tooFew, 9).ok).toBe(false)
  })
})
