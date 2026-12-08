import { describe, expect, it } from 'vitest'
import {
  QUOTE_EXPIRY_DAYS,
  decideQuoteAcceptance,
  issueQuote,
  quoteState,
  validateQuoteRequest,
} from '../src/billing/quotes'
import { closeDispute, evidencePlan, openDispute } from '../src/billing/dispute'
import {
  BILLING_LEGAL_MINIMUM,
  dataRequestEffect,
  decideRetentionPeriodChange,
  exportArchiveRetention,
  keepUntil,
  retentionMaySelect,
  retentionPassDecision,
  voidedRecordEffect,
  workspaceDeletionEffect,
} from '../src/billing/billing-retention'
import {
  billingYear,
  mayDownloadSummary,
  summarizeYear,
  type InvoiceRow,
} from '../src/billing/year-summary'

describe('a written quote (QTE-001 to QTE-003)', () => {
  it('needs the plan, the seat count and the period, and defaults none of them', () => {
    expect(validateQuoteRequest({ plan: ' ', seats: 10, period: 'annual' }).ok).toBe(false)
    expect(validateQuoteRequest({ plan: 'Pro', seats: null, period: 'annual' }).ok).toBe(false)
    expect(validateQuoteRequest({ plan: 'Pro', seats: 0, period: 'annual' }).ok).toBe(false)
    expect(validateQuoteRequest({ plan: 'Pro', seats: 10, period: null }).ok).toBe(false)
    expect(validateQuoteRequest({ plan: 'Pro', seats: 10, period: 'annual' })).toEqual({
      ok: true,
      request: { plan: 'Pro', seats: 10, period: 'annual' },
    })
  })

  it('issues a dated document with an expiry that charges nothing and starts nothing', () => {
    const d = issueQuote({
      request: { plan: 'Pro', seats: 10, period: 'annual' },
      pricedAt: {
        currency: 'USD',
        lines: [
          { label: 'Pro, 10 seats, annual', amountMinor: 189000 },
          { label: 'Onboarding', amountMinor: 0 },
        ],
      },
      issuedOn: '2026-06-01',
    })
    expect(d.ok).toBe(true)
    if (!d.ok) return
    expect(d.document).toMatchObject({
      kind: 'quote',
      plan: 'Pro',
      seats: 10,
      period: 'annual',
      currency: 'USD',
      totalMinor: 189000,
      issuedOn: '2026-06-01',
      expiresOn: '2026-07-01',
      chargesNothing: true,
      startsNothing: true,
      acceptancePath: 'billing-screen',
    })
    expect(QUOTE_EXPIRY_DAYS).toBe(30)
    expect(d.document.statement.key).toBe('billing.quote.statement')
    expect(d.mail.to).toBe('billing-contact')
    expect(d.mail.states).toContain('bounced')
    expect(d.downloadFromBillingScreen).toBe(true)
  })

  it('refuses a quote with no prices or an unusable amount', () => {
    const base = {
      request: { plan: 'Pro', seats: 1, period: 'monthly' as const },
      issuedOn: '2026-06-01',
    }
    expect(issueQuote({ ...base, pricedAt: { currency: 'USD', lines: [] } }).ok).toBe(false)
    expect(
      issueQuote({
        ...base,
        pricedAt: { currency: 'USD', lines: [{ label: 'Pro', amountMinor: -5 }] },
      }).ok,
    ).toBe(false)
  })

  it('stays open through its expiry day and refuses acceptance after it', () => {
    expect(quoteState({ expiresOn: '2026-07-01', today: '2026-07-01', accepted: false })).toBe(
      'open',
    )
    expect(quoteState({ expiresOn: '2026-07-01', today: '2026-07-02', accepted: false })).toBe(
      'expired',
    )
    const expired = decideQuoteAcceptance({ state: 'expired', plan: 'Pro', seats: 10 })
    expect(expired.ok === false && expired.reason.key).toBe('billing.quote.refusal.expired')
    expect(decideQuoteAcceptance({ state: 'open', plan: 'Pro', seats: 10 })).toEqual({
      ok: true,
      startsSubscription: true,
      chargesOnAcceptance: false,
      carriesQuotedPrices: true,
    })
    expect(decideQuoteAcceptance({ state: 'accepted', plan: 'Pro', seats: 10 }).ok).toBe(false)
  })
})

describe('a disputed charge (CBK-001 to CBK-003)', () => {
  const base = {
    source: 'provider' as const,
    providerEventId: 'evt_1',
    chargeReference: 'ch_9',
    amountMinor: 1900,
    currency: 'USD',
    reasonCategory: 'product_not_received',
    invoiceNumber: 'INV-2026-000041',
    openedOn: '2026-06-01',
    evidenceDeadlineOn: '2026-06-15',
    openDisputeCount: 0,
    refundOrCreditInFlight: false,
  }

  it('opens only from the provider event and keeps entitlements while it is open', () => {
    const d = openDispute({ ...base, source: 'support', providerEventId: null })
    expect(d.ok).toBe(false)
    const ok = openDispute(base)
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok).toMatchObject({
      state: 'open',
      entitlementsContinue: true,
      amountClawedBack: false,
      invoiceListMarks: true,
      repeatDisputeFlag: false,
      ledger: { keepsCharge: true, marksDisputed: true },
      evidence: { deadlineOn: '2026-06-15', shownOnBillingScreen: true, reconcileFirst: false },
    })
    expect(ok.notice).toMatchObject({
      to: 'owner',
      once: true,
      amountMinor: 1900,
      invoiceNumber: 'INV-2026-000041',
      reasonCategory: 'product_not_received',
      deadlineOn: '2026-06-15',
    })
  })

  it('flags a repeat dispute and reconciles a refund already in flight', () => {
    const d = openDispute({ ...base, openDisputeCount: 1, refundOrCreditInFlight: true })
    expect(d.ok && d.repeatDisputeFlag).toBe(true)
    expect(d.ok && d.evidence.reconcileFirst).toBe(true)
    expect(evidencePlan({ refundOrCreditInFlight: true })).toMatchObject({
      askOwnerFor: [],
      reconcileRefundFirst: true,
      blockUntilReconciled: true,
    })
    expect(evidencePlan({ refundOrCreditInFlight: false }).fromOurselves).toContain(
      'the issued invoice',
    )
  })

  it('closes with the money settled honestly', () => {
    expect(
      closeDispute({ state: 'open', outcome: 'won', creditNoteAlreadyIssued: false }),
    ).toMatchObject({
      ok: true,
      state: 'won',
      money: 'charge-stands',
      audit: { action: 'billing.dispute.closed', outcome: 'won' },
    })
    expect(
      closeDispute({ state: 'open', outcome: 'lost', creditNoteAlreadyIssued: false }),
    ).toMatchObject({
      money: 'charge-reversed',
    })
    expect(
      closeDispute({ state: 'open', outcome: 'lost', creditNoteAlreadyIssued: true }),
    ).toMatchObject({
      money: 'charge-reversed-with-credit-note',
    })
    expect(closeDispute({ state: 'won', outcome: 'won', creditNoteAlreadyIssued: false }).ok).toBe(
      false,
    )
  })
})

describe('billing records outlive the rest (BRR-001)', () => {
  it('sets a keep-until from a stated period and its source note', () => {
    const d = keepUntil({
      issuedOn: '2026-06-01',
      period: { jurisdiction: 'EG', years: 5, sourceNote: 'tax code art. 1' },
    })
    expect(d).toEqual({
      ok: true,
      keepUntil: '2031-06-01',
      period: { jurisdiction: 'EG', years: 5, sourceNote: 'tax code art. 1' },
    })
    expect(
      keepUntil({
        issuedOn: '2026-06-01',
        period: { jurisdiction: 'EG', years: 5, sourceNote: ' ' },
      }).ok,
    ).toBe(false)
    expect(
      keepUntil({
        issuedOn: '2026-06-01',
        period: { jurisdiction: 'EG', years: 0, sourceNote: 'x' },
      }).ok,
    ).toBe(false)
  })

  it('never lets the retention engine select a billing record', () => {
    expect(retentionMaySelect('invoice')).toBe(false)
    expect(retentionMaySelect('credit_note')).toBe(false)
    expect(retentionMaySelect('charge')).toBe(false)
    expect(retentionMaySelect('content')).toBe(true)
    expect(retentionMaySelect('export_archive')).toBe(true)
    expect(
      retentionPassDecision({ kind: 'invoice', keepUntil: '2031-06-01', today: '2026-06-01' }),
    ).toEqual({
      delete: false,
      reason: 'kept until 2031-06-01',
      tombstone: false,
    })
    expect(
      retentionPassDecision({ kind: 'invoice', keepUntil: '2026-05-01', today: '2026-06-01' }),
    ).toEqual({
      delete: true,
      reason: 'the legal period has passed',
      tombstone: true,
    })
    expect(
      retentionPassDecision({ kind: 'charge', keepUntil: null, today: '2026-06-01' }).delete,
    ).toBe(false)
  })

  it('survives workspace deletion, a data request and a void', () => {
    expect(workspaceDeletionEffect()).toMatchObject({
      deletesBillingRecords: false,
      stripsContentReferences: true,
      showsKeptUntilLine: true,
    })
    expect(dataRequestEffect().keepsBillingMinimum).toEqual(BILLING_LEGAL_MINIMUM)
    expect(BILLING_LEGAL_MINIMUM).toContain('invoice number')
    expect(voidedRecordEffect()).toMatchObject({ kept: true, keepUntilUnchanged: true })
    expect(exportArchiveRetention()).toEqual({ kind: 'workspace-setting', isBillingRecord: false })
  })

  it('changes a period forward only, with an audit entry', () => {
    const d = decideRetentionPeriodChange({
      actorCanEditConfig: true,
      currentYears: 5,
      nextYears: 7,
      sourceNote: 'updated guidance',
    })
    expect(d).toMatchObject({
      ok: true,
      shortensExistingRows: false,
      appliesForward: true,
      audit: { action: 'billing.retention.period.changed' },
    })
    expect(
      decideRetentionPeriodChange({
        actorCanEditConfig: false,
        currentYears: 5,
        nextYears: 7,
        sourceNote: 'x',
      }).ok,
    ).toBe(false)
    expect(
      decideRetentionPeriodChange({
        actorCanEditConfig: true,
        currentYears: 5,
        nextYears: 7,
        sourceNote: '',
      }).ok,
    ).toBe(false)
  })
})

describe("the year's billing summary (YBS-001)", () => {
  const rows: InvoiceRow[] = [
    {
      number: 'INV-2026-000001',
      issuedAt: '2026-01-15T10:00:00.000Z',
      currency: 'USD',
      netMinor: 10000,
      taxMinor: 1400,
      grossMinor: 11400,
      kind: 'invoice',
    },
    {
      number: 'INV-2026-000002',
      issuedAt: '2026-03-01T10:00:00.000Z',
      currency: 'USD',
      netMinor: 5000,
      taxMinor: 700,
      grossMinor: 5700,
      kind: 'invoice',
      disputed: true,
    },
    {
      number: 'CN-2026-000003',
      issuedAt: '2026-04-01T10:00:00.000Z',
      currency: 'USD',
      netMinor: 2000,
      taxMinor: 280,
      grossMinor: 2280,
      kind: 'credit_note',
    },
    {
      number: 'INV-2026-000004',
      issuedAt: '2026-06-01T10:00:00.000Z',
      currency: 'EUR',
      netMinor: 8000,
      taxMinor: 0,
      grossMinor: 8000,
      kind: 'invoice',
    },
    {
      number: 'INV-2025-000099',
      issuedAt: '2025-12-31T23:30:00.000Z',
      currency: 'USD',
      netMinor: 1,
      taxMinor: 0,
      grossMinor: 1,
      kind: 'invoice',
    },
  ]

  it('takes the year in the billing timezone, not the server one', () => {
    expect(billingYear('2025-12-31T23:30:00.000Z', 'UTC')).toBe(2025)
    expect(billingYear('2025-12-31T23:30:00.000Z', 'Africa/Cairo')).toBe(2026)
  })

  it('totals from the rows, with corrections on their own lines', () => {
    const s = summarizeYear({
      year: 2026,
      timeZone: 'UTC',
      invoices: rows,
      generatedAt: '2026-12-02T00:00:00.000Z',
    })
    expect(s.lines.map((l) => l.number)).toEqual([
      'INV-2026-000001',
      'INV-2026-000002',
      'CN-2026-000003',
      'INV-2026-000004',
    ])
    expect(s.subtotals).toEqual([
      { currency: 'EUR', netMinor: 8000, taxMinor: 0, grossMinor: 8000, correctionsMinor: 0 },
      {
        currency: 'USD',
        netMinor: 15000,
        taxMinor: 2100,
        grossMinor: 14820,
        correctionsMinor: 2280,
      },
    ])
    // The subtotal's gross is the year's actual total: the invoices' gross minus
    // the corrections, which are also stated on their own line (rule 3).
    const usd = s.subtotals.find((x) => x.currency === 'USD')
    expect(usd && usd.grossMinor + usd.correctionsMinor).toBe(17100)
    expect(s.splitByCurrency).toBe(true)
    expect(s.lines.find((l) => l.number === 'CN-2026-000003')?.effectMinor).toBe(-2280)
    expect(s.lines.find((l) => l.number === 'INV-2026-000002')?.disputed).toBe(true)
    expect(s.stored).toBe(false)
    expect(s.auditedDownload).toBe(true)
  })

  it('agrees with the numbering on a January boundary and says so for an empty year', () => {
    const s = summarizeYear({
      year: 2026,
      timeZone: 'Africa/Cairo',
      invoices: rows,
      generatedAt: '2026-12-02T00:00:00.000Z',
    })
    expect(s.lines.map((l) => l.number)).toContain('INV-2025-000099')
    const empty = summarizeYear({
      year: 2024,
      timeZone: 'UTC',
      invoices: rows,
      generatedAt: '2026-12-02T00:00:00.000Z',
    })
    expect(empty.empty).toBe(true)
    expect(empty.note).toBe('No invoices were issued in 2024.')
  })

  it('is available to the owner and the billing contacts on any plan', () => {
    expect(mayDownloadSummary({ role: 'owner', plan: 'free' }).allowed).toBe(true)
    expect(mayDownloadSummary({ role: 'billing-contact', plan: 'free' }).allowed).toBe(true)
    expect(mayDownloadSummary({ role: 'admin', plan: 'paid' }).allowed).toBe(false)
    expect(mayDownloadSummary({ role: 'member', plan: 'paid' }).allowed).toBe(false)
  })
})
