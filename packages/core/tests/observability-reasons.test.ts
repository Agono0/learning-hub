import { describe, expect, it } from 'vitest'

import { DELIVERY_DECISIONS } from '../src/notification-center'
import {
  DELIVERY_ERROR_REASON,
  DELIVERY_REASONS,
  REASON_WORDS,
  decisionOutcome,
  decisionWords,
  reasonCoverage,
  reasonWords,
  reasonsImplyingIntent,
  recordDelivery,
} from '../src/observability/reasons'

describe('REL-2304 a decision is recorded with its reason', () => {
  it('keeps the outcome and the reason as separate fields', () => {
    const record = recordDelivery({ deliveryId: 'd1', decision: 'suppress_quiet_hours' })
    expect(record.outcome).toBe('suppressed')
    expect(record.reason).toBe('suppress_quiet_hours')
  })

  it('takes its reason codes from the ledger decision set rather than a second one', () => {
    for (const decision of DELIVERY_DECISIONS) expect(DELIVERY_REASONS).toContain(decision)
    expect(DELIVERY_REASONS).toHaveLength(DELIVERY_DECISIONS.length + 1)
    expect(DELIVERY_REASONS).toContain(DELIVERY_ERROR_REASON)
  })

  it('refuses a decision outside the set, so no suppression is unexplained', () => {
    expect(() => recordDelivery({ deliveryId: 'd1', decision: '' })).toThrow()
    expect(() => recordDelivery({ deliveryId: 'd1', decision: 'because I said so' })).toThrow()
  })

  it('derives the outcome from the decision instead of trusting a caller', () => {
    expect(decisionOutcome('deliver')).toBe('delivered')
    for (const decision of DELIVERY_DECISIONS.filter((d) => d !== 'deliver')) {
      expect(decisionOutcome(decision)).toBe('suppressed')
    }
  })

  it('records a send that failed after the row was written as the one failure reason', () => {
    const record = recordDelivery({ deliveryId: 'd1', decision: 'deliver', failed: true })
    expect(record.outcome).toBe('failed')
    expect(record.reason).toBe(DELIVERY_ERROR_REASON)
    expect(() =>
      recordDelivery({ deliveryId: 'd1', decision: 'suppress_dnd', failed: true }),
    ).toThrow()
  })

  it('gives every reason code words in both languages', () => {
    expect(reasonCoverage()).toEqual([])
    for (const reason of DELIVERY_REASONS) {
      expect(REASON_WORDS[reason].en.length).toBeGreaterThan(0)
      expect(REASON_WORDS[reason].ar.length).toBeGreaterThan(0)
    }
  })

  it('reads the words in the reader language', () => {
    const record = recordDelivery({ deliveryId: 'd1', decision: 'suppress_quiet_hours' })
    expect(reasonWords(record, 'en')).toBe('Quiet hours (sleep protected)')
    expect(reasonWords(record, 'ar')).toMatch(/[\u0600-\u06FF]/)
    expect(decisionWords('suppress_cap', 'ar')).toMatch(/[\u0600-\u06FF]/)
  })

  it('uses no reason that guesses at a person or implies intent', () => {
    expect(reasonsImplyingIntent()).toEqual([])
  })
})
