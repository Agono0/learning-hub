import { describe, expect, it } from 'vitest'
import {
  billingYear,
  buildSummary,
  correctionLines,
  generation,
  type SummaryInvoice,
} from '../src/billing/annual-summary'

function invoice(over: Partial<SummaryInvoice> = {}): SummaryInvoice {
  return {
    number: 'INV-2026-000001',
    issuedAt: '2026-06-01T10:00:00Z',
    currency: 'EGP',
    netMinor: 100000,
    taxMinor: 14000,
    grossMinor: 114000,
    kind: 'invoice',
    ...over,
  }
}

describe("the year's billing summary (YBS-001)", () => {
  it('reads the year in the billing timezone, so a 00:30 new-year invoice belongs to the new year', () => {
    expect(billingYear({ issuedAt: '2026-12-31T22:30:00Z', billingTimezone: 'Africa/Cairo' })).toBe(
      2027,
    )
    expect(billingYear({ issuedAt: '2026-12-31T22:30:00Z', billingTimezone: 'UTC' })).toBe(2026)
  })

  it('totals from the stored rows and agrees with them', () => {
    const summary = buildSummary({
      year: 2026,
      billingTimezone: 'Africa/Cairo',
      actorRole: 'owner',
      invoices: [
        invoice(),
        invoice({ number: 'INV-2026-000002', netMinor: 50000, taxMinor: 7000, grossMinor: 57000 }),
        invoice({ number: 'INV-2025-000009', issuedAt: '2025-12-01T10:00:00Z' }),
      ],
    })
    expect(summary.ok).toBe(true)
    if (!summary.ok) throw new Error('expected a summary')
    expect(summary.lines).toHaveLength(2)
    // Minor units with the currency, never a formatted string: the screen decides the digits, so a
    // total reads the way the invoice rows beside it read (spec 13.11).
    expect(summary.subtotals).toEqual([
      {
        currency: 'EGP',
        netMinor: 150_000,
        taxMinor: 21_000,
        grossMinor: 171_000,
        invoiceCount: 2,
      },
    ])
    expect(summary.splitByCurrency).toBe(false)
  })

  it('splits the year by currency instead of converting', () => {
    const summary = buildSummary({
      year: 2026,
      billingTimezone: 'Africa/Cairo',
      actorRole: 'owner',
      invoices: [
        invoice(),
        invoice({
          number: 'INV-2026-000002',
          currency: 'USD',
          netMinor: 4900,
          taxMinor: 0,
          grossMinor: 4900,
        }),
      ],
    })
    if (!summary.ok) throw new Error('expected a summary')
    expect(summary.splitByCurrency).toBe(true)
    expect(summary.subtotals.map((s) => s.currency)).toEqual(['EGP', 'USD'])
    expect(summary.subtotals[1].grossMinor).toBe(4_900)
  })

  it('shows credit notes, voided invoices and disputes as their own lines', () => {
    const lines = correctionLines({
      invoices: [
        invoice(),
        invoice({ number: 'INV-2026-000002', kind: 'credit_note' }),
        invoice({ number: 'INV-2026-000003', kind: 'voided' }),
        invoice({ number: 'INV-2026-000004', disputeOpen: true }),
      ],
    })
    expect(lines).toHaveLength(3)
    expect(lines[0]).toContain('credit note')
    expect(lines[1]).toContain('voided invoice')
    expect(lines[2]).toContain('disputed')
  })

  it('says so in one line for a year with no invoices', () => {
    const summary = buildSummary({
      year: 2024,
      billingTimezone: 'Africa/Cairo',
      actorRole: 'owner',
      invoices: [invoice()],
    })
    if (!summary.ok) throw new Error('expected a summary')
    expect(summary.lines).toHaveLength(0)
    expect(summary.emptyLine).toBe('No invoices were issued in 2024.')
  })

  it('is for the owner and billing contacts only, on any plan', () => {
    const refused = buildSummary({
      year: 2026,
      billingTimezone: 'Africa/Cairo',
      actorRole: 'member',
      invoices: [invoice()],
    })
    expect(refused.ok).toBe(false)
    const allowed = buildSummary({
      year: 2026,
      billingTimezone: 'Africa/Cairo',
      actorRole: 'billing',
      invoices: [invoice()],
    })
    if (!allowed.ok) throw new Error('expected a summary')
    expect(allowed.accessNote).toContain('on any plan')
  })

  it('is generated on request, never stored, and the download is audited', () => {
    const made = generation({ actorId: 'owner-1', year: 2026, at: '2027-01-10T00:00:00Z' })
    expect(made.stored).toBe(false)
    expect(made.audit.action).toBe('billing.summary.downloaded')
    expect(made.line).toContain('never stored')
  })
})
