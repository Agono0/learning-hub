import { describe, expect, it } from 'vitest'
import {
  INVOICE_PREFIX,
  INVOICE_SEQUENCE_PADDING,
  acrossYearBoundary,
  assignAtIssue,
  correctionNumber,
  documentedFormat,
  gapsInLedger,
  issueYearIn,
  recordGap,
  type NumberCounter,
} from '../src/billing/invoice-numbering'

const counter: NumberCounter = { workspaceId: 'w1', lastSequence: 122 }

describe('invoice numbering (NUM-001 to NUM-003)', () => {
  it('assigns a padded number at issue and increases the counter', () => {
    const issued = assignAtIssue({
      counter,
      issuedAt: '2026-06-01T09:00:00Z',
      billingTimezone: 'Africa/Cairo',
      isDraft: false,
      transactionOpen: true,
    })
    expect(issued.ok).toBe(true)
    if (!issued.ok) throw new Error('expected a number')
    expect(issued.number).toBe('INV-2026-000123')
    expect(issued.counter.lastSequence).toBe(123)
    expect(INVOICE_PREFIX).toBe('INV')
    expect(INVOICE_SEQUENCE_PADDING).toBe(6)
  })

  it('refuses to number a draft and refuses outside the issuing transaction', () => {
    const draft = assignAtIssue({
      counter,
      issuedAt: '2026-06-01T09:00:00Z',
      billingTimezone: 'Africa/Cairo',
      isDraft: true,
      transactionOpen: true,
    })
    expect(draft.ok).toBe(false)
    const outside = assignAtIssue({
      counter,
      issuedAt: '2026-06-01T09:00:00Z',
      billingTimezone: 'Africa/Cairo',
      isDraft: false,
      transactionOpen: false,
    })
    expect(outside.ok).toBe(false)
    if (outside.ok) throw new Error('expected a refusal')
    expect(outside.reason).toContain('inside the issuing transaction')
  })

  it('takes the year from the billing timezone, so a new-year invoice is not last year', () => {
    // 22:30Z on 31 December is already 00:30 on 1 January in Cairo.
    expect(issueYearIn({ issuedAt: '2026-12-31T22:30:00Z', billingTimezone: 'Africa/Cairo' })).toBe(
      2027,
    )
    expect(issueYearIn({ issuedAt: '2026-12-31T22:30:00Z', billingTimezone: 'UTC' })).toBe(2026)
  })

  it('continues the sequence across the year boundary', () => {
    const crossed = acrossYearBoundary({
      counter,
      before: '2026-12-20T09:00:00Z',
      after: '2027-01-05T09:00:00Z',
      billingTimezone: 'Africa/Cairo',
    })
    expect(crossed.before).toBe('INV-2026-000123')
    expect(crossed.after).toBe('INV-2027-000124')
    expect(crossed.sequenceContinues).toBe(true)
  })

  it('numbers a correction in the same sequence and names the invoice it corrects', () => {
    const correction = correctionNumber({
      counter,
      issuedAt: '2026-06-10T09:00:00Z',
      billingTimezone: 'Africa/Cairo',
      correctsInvoice: 'INV-2026-000100',
    })
    expect(correction.number).toBe('INV-2026-000123')
    expect(correction.names).toBe('INV-2026-000100')
    expect(correction.counter.lastSequence).toBe(123)
  })

  it('documents the format and checks issued numbers against it', () => {
    const docs = documentedFormat()
    expect(docs.line).toContain('INV-YYYY-000000')
    expect(docs.matches('INV-2026-000123')).toBe(true)
    expect(docs.matches('INV-2026-123')).toBe(false)
    expect(docs.matches('2026-000123')).toBe(false)
  })

  it('records a gap with its reason and lists gaps in the ledger', () => {
    const rollback = recordGap({
      number: 'INV-2026-000124',
      reasonClass: 'rollback',
      at: '2026-06-02T00:00:00Z',
    })
    expect(rollback.gap.reason).toBe('rollback')
    expect(rollback.line).toContain('rolled back')
    const erasure = recordGap({
      number: 'INV-2026-000125',
      reasonClass: 'erasure',
      at: '2026-06-03T00:00:00Z',
    })
    expect(erasure.line).toContain('The number and the reason stay; the content does not')
    const ledger = gapsInLedger({
      gaps: [
        { number: 'INV-2026-000124', reason: 'rollback' },
        { number: 'INV-2026-000125', reason: 'erasure' },
      ],
    })
    expect(ledger.lines).toHaveLength(2)
    expect(ledger.ownerVisible).toBe(true)
  })
})
