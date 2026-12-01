import { describe, expect, it } from 'vitest'
import {
  CURRENCY_CHANGE_WINDOW_DAYS,
  billingScreenLine,
  changeRecord,
  invoiceList,
  providerRejection,
  requestChange,
  type CurrencyState,
} from '../src/billing/currency'

const state: CurrencyState = { current: 'EGP', pending: null, lastChangedAt: null }

describe('changing the billing currency (CUC-001 to CUC-003)', () => {
  it('changes the currency for future invoices only, at the next renewal, with the live price', () => {
    const change = requestChange({
      actorId: 'owner-1',
      state,
      target: 'USD',
      supported: ['EGP', 'USD', 'EUR'],
      livePrice: { amount: '49.00', currency: 'USD' },
      nextRenewal: '2026-07-01',
      paymentFailing: false,
      now: '2026-06-05T00:00:00Z',
    })
    expect(change.ok).toBe(true)
    if (!change.ok) throw new Error('expected a change')
    expect(change.pending.effectiveOn).toBe('2026-07-01')
    expect(change.confirm.priceLine).toContain('49.00 USD')
    expect(change.confirm.priceLine).toContain('not converted')
    expect(change.confirm.windowLine).toContain('Future invoices only')
    expect(change.confirm.timezoneLine).toContain('separate setting')
    expect(change.audit.priceShown).toBe('49.00 USD')
    expect(changeRecord({ audit: change.audit }).line).toContain('from EGP to USD')
  })

  it('refuses a currency the provider does not bill this plan in', () => {
    const refused = requestChange({
      actorId: 'owner-1',
      state,
      target: 'JPY',
      supported: ['EGP', 'USD'],
      livePrice: { amount: '1', currency: 'JPY' },
      nextRenewal: '2026-07-01',
      paymentFailing: false,
      now: '2026-06-05T00:00:00Z',
    })
    expect(refused.ok).toBe(false)
    if (refused.ok) throw new Error('expected a refusal')
    expect(refused.kind).toBe('unsupported')
    expect(refused.reason).toContain('not a currency the provider bills')
  })

  it('limits changes to one per window and shows the window', () => {
    const refused = requestChange({
      actorId: 'owner-1',
      state: { current: 'USD', pending: null, lastChangedAt: '2026-06-01T00:00:00Z' },
      target: 'EGP',
      supported: ['EGP', 'USD'],
      livePrice: { amount: '1200.00', currency: 'EGP' },
      nextRenewal: '2026-07-01',
      paymentFailing: false,
      now: '2026-06-05T00:00:00Z',
    })
    expect(refused.ok).toBe(false)
    if (refused.ok) throw new Error('expected a refusal')
    expect(refused.kind).toBe('window')
    expect(refused.reason).toContain(String(CURRENCY_CHANGE_WINDOW_DAYS))
  })

  it('refuses while a payment is failing and while another billing change is pending', () => {
    const dunning = requestChange({
      actorId: 'owner-1',
      state,
      target: 'USD',
      supported: ['USD'],
      livePrice: { amount: '49.00', currency: 'USD' },
      nextRenewal: '2026-07-01',
      paymentFailing: true,
      now: '2026-06-05T00:00:00Z',
    })
    expect(dunning.ok).toBe(false)
    if (dunning.ok) throw new Error('expected a refusal')
    expect(dunning.kind).toBe('dunning')

    const stacked = requestChange({
      actorId: 'owner-1',
      state: {
        current: 'EGP',
        pending: { currency: 'EUR', effectiveOn: '2026-07-01' },
        lastChangedAt: null,
      },
      target: 'USD',
      supported: ['USD'],
      livePrice: { amount: '49.00', currency: 'USD' },
      nextRenewal: '2026-07-01',
      paymentFailing: false,
      now: '2026-06-05T00:00:00Z',
    })
    expect(stacked.ok).toBe(false)
    if (stacked.ok) throw new Error('expected a refusal')
    expect(stacked.kind).toBe('stacked')
    expect(stacked.reason).toContain('EUR')
  })

  it('leaves the subscription as it was when the provider rejects the change', () => {
    const rejection = providerRejection({
      reasonClass: 'currency not supported for this tax region',
      current: 'EGP',
    })
    expect(rejection.subscriptionUnchanged).toBe('EGP')
    expect(rejection.line).toContain('still bills in EGP')
    expect(rejection.audit).toBe('billing.currency.attempt_failed')
  })

  it('reads every invoice in its issued currency and states the basis of a cross-currency total', () => {
    const list = invoiceList({
      invoices: [
        { id: 'inv-1', amount: '1200.00', currency: 'EGP' },
        { id: 'inv-2', amount: '49.00', currency: 'USD' },
      ],
    })
    expect(list.lines).toEqual(['inv-1: 1200.00 EGP', 'inv-2: 49.00 USD'])
    expect(list.crossCurrencyTotal?.basis).toContain('no conversion is applied')
    expect(
      invoiceList({ invoices: [{ id: 'inv-1', amount: '1.00', currency: 'EGP' }] })
        .crossCurrencyTotal,
    ).toBeNull()
  })

  it('names the pending change on screen and keeps it out of analytics', () => {
    const screen = billingScreenLine({
      state: {
        current: 'EGP',
        pending: { currency: 'USD', effectiveOn: '2026-07-01' },
        lastChangedAt: '2026-05-01T00:00:00Z',
      },
    })
    expect(screen.line).toContain('then in USD')
    expect(screen.inAnalytics).toBe(false)
    expect(billingScreenLine({ state }).line).toBe('This workspace bills in EGP.')
  })
})
