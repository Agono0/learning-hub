import { describe, expect, it } from 'vitest'
import {
  invoiceLines,
  periodHistoryEntry,
  requestPeriodChange,
  type BillingPeriod,
} from '../src/billing/period'

const base = {
  actorId: 'owner-1',
  current: 'monthly' as BillingPeriod,
  target: 'annual' as BillingPeriod,
  livePrice: { amount: '490.00', currency: 'EGP' },
  proration: { credit: '120.00 EGP', charge: '490.00 EGP' },
  newPeriodStartsOn: '2026-06-05',
  paidThrough: '2027-03-01',
  paymentFailing: false,
  pendingChange: null,
}

describe('changing the billing period (BPR-001 to BPR-003)', () => {
  it('shows the credit and the charge as two lines and says the plan is unchanged', () => {
    const change = requestPeriodChange(base)
    expect(change.ok).toBe(true)
    if (!change.ok) throw new Error('expected a change')
    expect(change.effective).toBe('now')
    expect(change.panel.lines).toHaveLength(2)
    expect(change.panel.lines[0]).toContain('Credit for unused monthly time')
    expect(change.panel.lines[1]).toContain('490.00 EGP')
    expect(change.panel.planUnchangedLine).toContain('not which plan you are on')
    expect(change.panel.priceLine).toContain('current price book')
    expect(change.audit.priceShown).toBe('490.00 EGP')
  })

  it('states the paid remainder for annual to monthly and waits for the end of paid time', () => {
    const change = requestPeriodChange({
      ...base,
      current: 'annual',
      target: 'monthly',
      livePrice: { amount: '49.00', currency: 'EGP' },
      proration: { remainderRule: 'The unused annual time is credited on the next invoice.' },
    })
    expect(change.ok).toBe(true)
    if (!change.ok) throw new Error('expected a change')
    expect(change.effective).toBe('end of paid period')
    expect(change.panel.effectiveOn).toBe('2027-03-01')
    expect(change.panel.lines[0]).toContain('paid annual time runs to 2027-03-01')
    expect(change.panel.lines[0]).toContain('credited on the next invoice')
  })

  it('refuses a switch while a payment is failing, and records the refusal', () => {
    const refused = requestPeriodChange({ ...base, paymentFailing: true })
    expect(refused.ok).toBe(false)
    if (refused.ok) throw new Error('expected a refusal')
    expect(refused.reason).toContain('waits until the payment state clears')
    expect(refused.recorded).toBe(true)
    expect(
      periodHistoryEntry({ kind: 'period', outcome: 'refused', reason: 'payment failing' }).line,
    ).toContain('refused (payment failing)')
  })

  it('refuses a stacked switch and names the pending one', () => {
    const refused = requestPeriodChange({ ...base, pendingChange: 'annual' })
    expect(refused.ok).toBe(false)
    if (refused.ok) throw new Error('expected a refusal')
    expect(refused.reason).toContain('already pending')
  })

  it('puts the switch on its own invoice lines', () => {
    const lines = invoiceLines({
      from: 'monthly',
      to: 'annual',
      credit: '120.00 EGP',
      charge: '490.00 EGP',
    })
    expect(lines[0]).toBe('Billing period change: monthly to annual')
    expect(lines[1]).toContain('Proration credit')
    expect(lines[2]).toContain('Period charge')
  })

  it('marks period changes apart from plan changes and keeps instrument details out', () => {
    const period = periodHistoryEntry({ kind: 'period', outcome: 'applied', figures: '490.00 EGP' })
    const plan = periodHistoryEntry({ kind: 'plan', outcome: 'applied', figures: 'pro to team' })
    expect(period.label).toBe('Billing period change')
    expect(plan.label).toBe('Plan change')
    expect(period.line).toContain('applied with the figures shown')
    expect(period.inAnalytics).toBe(false)
    expect(period.instrumentDetails).toBe(false)
  })
})
