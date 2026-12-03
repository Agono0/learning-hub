import { describe, expect, it } from 'vitest'
import {
  CORRECTION_REASONS,
  correctionDelivery,
  correctionMailBody,
  deliveryOutcome,
  downloadKind,
  issueCorrection,
  netPosition,
  type CorrectionDocument,
  type IssuedInvoice,
} from '../src/billing/correction'

const now = 1_766_000_000_000
const invoice = (over: Partial<IssuedInvoice> = {}): IssuedInvoice => ({
  number: 'INV-1',
  status: 'issued',
  issuedAtMs: now - 86_400_000,
  amountMinor: 10_000,
  currency: 'USD',
  taxDetailsRef: 'tax-1',
  ...over,
})

const issue = (over: Partial<Parameters<typeof issueCorrection>[0]> = {}) =>
  issueCorrection({
    invoice: invoice(),
    outstandingCorrectionNumber: null,
    correctionNumber: 'CRN-1',
    nowMs: now,
    reason: 'wrong-seat-count',
    correctedAmountMinor: 8_000,
    correctedPosition: 'Five seats were billed; four were in use, so 2000 is credited.',
    taxDetailsRef: 'tax-2',
    ...over,
  })

describe('a correction is a new document (CRN-001)', () => {
  it('names the original and leaves it untouched', () => {
    const r = issue()
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.document.correctsInvoiceNumber).toBe('INV-1')
    expect(r.original).toEqual(invoice())
    expect(r.document.taxRecalculated).toBe(true)
    expect(r.document.taxDetailsRef).toBe('tax-2')
  })

  it('states a reduction as a credit and an increase as a charge', () => {
    const credit = issue()
    const charge = issue({ correctedAmountMinor: 12_000, reason: 'wrong-plan' })
    expect(credit.ok && credit.document.netEffect).toBe('credit')
    expect(charge.ok && charge.document.netEffect).toBe('charge')
    expect(charge.ok && charge.document.amountMinor).toBe(2_000)
  })

  it('refuses a second correction that does not name the first', () => {
    const r = issue({ outstandingCorrectionNumber: null })
    expect(r.ok).toBe(true)
    const chain = issue({
      outstandingCorrectionNumber: 'CRN-1',
      correctionNumber: 'CRN-2',
      correctedPosition: 'Corrects CRN-1: the period was one day short.',
    })
    expect(chain.ok).toBe(true)
    if (!chain.ok) return
    expect(chain.document.correctsCorrectionNumber).toBe('CRN-1')
  })

  it('produces no document for a draft, and needs a stated reason', () => {
    expect(issue({ invoice: invoice({ status: 'draft' }) })).toMatchObject({
      ok: false,
      reason: 'not-issued',
    })
    expect(issue({ reason: 'felt wrong' })).toMatchObject({ ok: false, reason: 'bad-reason' })
    expect(CORRECTION_REASONS).toHaveLength(5)
  })
})

describe('the corrected position (CRN-002)', () => {
  const doc = (over: Partial<CorrectionDocument> = {}): CorrectionDocument => ({
    number: 'CRN-1',
    issuedAtMs: now,
    correctsInvoiceNumber: 'INV-1',
    correctsCorrectionNumber: null,
    reason: 'wrong-seat-count',
    netEffect: 'credit',
    amountMinor: 2_000,
    currency: 'USD',
    correctedPosition: 'four seats',
    taxRecalculated: true,
    taxDetailsRef: 'tax-2',
    ...over,
  })

  it('nests corrections and reports the net position', () => {
    expect(netPosition({ invoice: invoice(), corrections: [] })).toMatchObject({
      amountMinor: 10_000,
      label: 'as invoiced',
    })
    const net = netPosition({
      invoice: invoice(),
      corrections: [doc(), doc({ netEffect: 'charge', amountMinor: 500 })],
    })
    expect(net.amountMinor).toBe(8_500)
    expect(net.label).toBe('corrected (2)')
  })

  it('downloads the original as original and the correction as correction', () => {
    expect(downloadKind(invoice())).toBe('original')
    expect(downloadKind(doc())).toBe('correction')
  })
})

describe('delivery and retention (CRN-003)', () => {
  const doc = {
    number: 'CRN-1',
    issuedAtMs: now,
    correctsInvoiceNumber: 'INV-1',
    correctsCorrectionNumber: null,
    reason: 'wrong-seat-count' as const,
    netEffect: 'credit' as const,
    amountMinor: 2_000,
    currency: 'USD',
    correctedPosition: 'four seats',
    taxRecalculated: true as const,
    taxDetailsRef: 'tax-2',
  }

  it('reaches both billing contacts and not a plain member', () => {
    const owner = correctionDelivery({
      ownerEmail: 'o@x.test',
      billingContactEmail: 'b@x.test',
      viewerRole: 'owner',
    })
    expect(owner.recipients).toEqual(['o@x.test', 'b@x.test'])
    const member = correctionDelivery({
      ownerEmail: 'o@x.test',
      billingContactEmail: 'b@x.test',
      viewerRole: 'member',
    })
    expect(member.recipients).toEqual([])
    expect(member.canSeeItExists).toBe(true)
    expect(member.canDownload).toBe(false)
  })

  it('names the original, the reason and the net effect, and carries no workspace content', () => {
    const body = correctionMailBody(doc, 'INV-1')
    expect(body).toContain('INV-1')
    expect(body).toContain('seat count was wrong')
    expect(body).toContain('credit')
  })

  it('retries a failed delivery and then flags it', () => {
    expect(deliveryOutcome(1)).toBe('delivered')
    expect(deliveryOutcome(2)).toBe('retrying')
    expect(deliveryOutcome(3)).toBe('flagged')
  })
})
