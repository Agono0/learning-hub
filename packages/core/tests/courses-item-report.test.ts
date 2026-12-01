/** Reporting a wrong marked answer (LMS-219): no auto change, routing and the outcome. */
import { describe, expect, it } from 'vitest'
import {
  accept,
  marksAfterReport,
  outcomeMessage,
  report,
  routedTo,
  type Bank,
} from '../src/courses/item-report'

const banks: Bank[] = [
  { ownerId: 'bank-owner', itemIds: ['i1', 'i2'] },
  { ownerId: 'course-owner', itemIds: ['i9'] },
]

describe('item reports', () => {
  it('carries the item, the bank version and the answer', () => {
    const r = report({
      id: 'r1',
      itemId: 'i1',
      bankVersion: 4,
      learnerId: 'l1',
      answer: 'B',
      at: 10,
    })
    expect(r).toEqual({
      id: 'r1',
      itemId: 'i1',
      bankVersion: 4,
      learnerId: 'l1',
      answer: 'B',
      state: 'sent',
      at: 10,
    })
  })

  it('changes no mark on its own', () => {
    const r = report({
      id: 'r1',
      itemId: 'i1',
      bankVersion: 4,
      learnerId: 'l1',
      answer: 'B',
      at: 10,
    })
    expect(marksAfterReport(r)).toEqual({ changed: false, state: 'sent' })
  })

  it('routes a shared item to the bank owner', () => {
    expect(routedTo('i1', banks)).toBe('bank-owner')
    expect(routedTo('i9', banks)).toBe('course-owner')
    expect(routedTo('nope', banks)).toBeNull()
  })

  it('accepting records a correction and re-marks only what the rule allows', () => {
    const r = report({
      id: 'r1',
      itemId: 'i1',
      bankVersion: 4,
      learnerId: 'l1',
      answer: 'B',
      at: 10,
    })
    const out = accept({ report: r, correct: 'C', at: 20, releasedRemarks: 0 })
    expect(out.report.state).toBe('accepted')
    expect(out.correction).toEqual({ itemId: 'i1', correct: 'C', at: 20, fromReportId: 'r1' })
    expect(out.remarks).toBe(0)
    expect(accept({ report: r, correct: 'C', at: 20, releasedRemarks: 3 }).remarks).toBe(3)
  })

  it('tells the learner once, with a different sentence per outcome', () => {
    const sent = report({
      id: 'r1',
      itemId: 'i1',
      bankVersion: 4,
      learnerId: 'l1',
      answer: 'B',
      at: 10,
    })
    expect(outcomeMessage({ ...sent, state: 'accepted' })).toContain('corrected its marked answer')
    expect(outcomeMessage({ ...sent, state: 'declined' })).toContain('marked answer stands')
  })
})
