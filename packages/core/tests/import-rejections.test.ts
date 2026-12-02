import { describe, expect, it } from 'vitest'
import {
  MAX_REASON_CHARS,
  MAX_REJECTION_REASONS,
  collectRejections,
  describeRejections,
  reasonText,
} from '../src/import/rejections'

const failure = (index: number, errors: string[]) => ({ index, errors })

describe('IRS-001 rule 8: the first 20 rejection reasons', () => {
  it('carries the reasons in file order with their positions', () => {
    const report = collectRejections([
      failure(3, ['basic.front: Required']),
      failure(7, ['basic.back: Required']),
    ])
    expect(report.reasons).toEqual([
      { index: 3, reason: 'basic.front: Required' },
      { index: 7, reason: 'basic.back: Required' },
    ])
    expect(report.truncated).toBe(false)
    expect(report.total).toBe(2)
  })

  it('caps at 20 and says it truncated rather than silently dropping the rest', () => {
    const many = Array.from({ length: 25 }, (_, i) => failure(i + 1, ['basic.front: Required']))
    const report = collectRejections(many)
    expect(report.reasons).toHaveLength(MAX_REJECTION_REASONS)
    expect(report.reasons[0]!.index).toBe(1)
    expect(report.truncated).toBe(true)
    expect(report.total).toBe(25)
  })

  it('never returns more than the cap even when asked for more', () => {
    const many = Array.from({ length: 30 }, (_, i) => failure(i + 1, ['x']))
    expect(collectRejections(many, 100).reasons).toHaveLength(MAX_REJECTION_REASONS)
  })

  it('states an unknown reason instead of inventing one', () => {
    const report = collectRejections([failure(2, []), failure(4, ['   '])])
    expect(report.reasons.map((r) => r.reason)).toEqual(['unknown', 'unknown'])
  })

  it('joins several errors and shortens a long one', () => {
    expect(reasonText(['a: one', 'b: two'])).toBe('a: one; b: two')
    const long = reasonText([`x: ${'y'.repeat(400)}`])
    expect(long.length).toBeLessThanOrEqual(MAX_REASON_CHARS)
    expect(long.endsWith('…')).toBe(true)
  })
})

describe('the summary line', () => {
  it('names the first reasons and counts the rest', () => {
    const report = collectRejections(
      Array.from({ length: 5 }, (_, i) => failure(i + 1, ['basic.front: Required'])),
    )
    expect(describeRejections(report)).toBe(
      'card 1: basic.front: Required; card 2: basic.front: Required (and 3 more)',
    )
  })

  it('says nothing when nothing was refused, and never claims a list it does not have', () => {
    expect(describeRejections(collectRejections([]))).toBeNull()
    const one = collectRejections([failure(9, ['basic.back: Required'])])
    expect(describeRejections(one)).toBe('card 9: basic.back: Required')
  })
})
