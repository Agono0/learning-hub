import { describe, expect, it } from 'vitest'

import {
  DELIVERY_REASONS,
  REASON_WORDS,
  reasonCoverage,
  reasonWords,
  reasonsImplyingIntent,
  recordDelivery,
} from '../src/observability/reasons'

describe('REL-2304 a decision is recorded with its reason', () => {
  it('keeps the outcome and the reason as separate fields', () => {
    const record = recordDelivery({
      deliveryId: 'd1',
      outcome: 'suppressed',
      reason: 'quiet-hours',
    })
    expect(record.outcome).toBe('suppressed')
    expect(record.reason).toBe('quiet-hours')
  })

  it('refuses a suppression with no reason and a reason outside the set', () => {
    expect(() => recordDelivery({ deliveryId: 'd1', outcome: 'suppressed' })).toThrow()
    expect(() =>
      recordDelivery({ deliveryId: 'd1', outcome: 'suppressed', reason: 'because I said so' }),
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
    const record = recordDelivery({
      deliveryId: 'd1',
      outcome: 'delivered',
      reason: 'no-pending-work',
    })
    expect(reasonWords(record, 'en')).toContain('nothing due')
    expect(reasonWords(record, 'ar')).toMatch(/[\u0600-\u06FF]/)
  })

  it('uses no reason that guesses at a person or implies intent', () => {
    expect(reasonsImplyingIntent()).toEqual([])
  })

  it('refuses an outcome outside the fixed set', () => {
    expect(() =>
      recordDelivery({ deliveryId: 'd1', outcome: 'ignored' as never, reason: 'quiet-hours' }),
    ).toThrow()
  })
})
