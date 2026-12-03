/**
 * The tax line and the one-off line (TAX-001 to TAX-003, OTC-001 to OTC-003).
 *
 * The two rules the billing screen leans on: a tax figure is the provider's and is shown as stated,
 * and an address the provider could not assess says so instead of showing a silent zero; a one-off
 * line is its own kind and never counts in the recurring total.
 */
import { describe, expect, it } from 'vitest'
import {
  TAX_BASIS_NOTE,
  TAX_NOT_ASSESSED_NOTE,
  taxChangeEffect,
  taxLine,
} from '../src/billing/sales-tax'
import {
  carriedToNextInvoice,
  decideOneOffAct,
  isOneOff,
  makeOneOffLine,
  oneOffTotalMinor,
  recurringTotalMinor,
} from '../src/billing/one-off-charge'

describe('sales tax on an invoice', () => {
  it('stores the provider figures as returned and never recomputes them', () => {
    const line = taxLine({
      providerTax: { ratePercent: 14, baseMinor: 10_000, amountMinor: 1_400 },
    })
    expect(line.ok).toBe(true)
    if (!line.ok || !line.assessed) throw new Error('expected an assessed line')
    expect(line.ratePercent).toBe(14)
    expect(line.baseMinor).toBe(10_000)
    expect(line.amountMinor).toBe(1_400)
    expect(line.source).toBe('provider')
    expect(line.recomputedByUs).toBe(false)
    expect(line.basisNote).toBe(TAX_BASIS_NOTE)
    expect(line.discountTreatment).toBe('as-provider-applied')
  })

  it('says "not assessed" when the provider returned nothing, never a silent zero', () => {
    const line = taxLine({ providerTax: null })
    expect(line.ok).toBe(true)
    if (!line.ok || line.assessed) throw new Error('expected an unassessed line')
    expect(line.showsZero).toBe(false)
    expect(line.basisNote).toBe(TAX_NOT_ASSESSED_NOTE)
    expect(line.owner).toBe('provider-address-check')
  })

  it('treats unusable provider figures as not assessed rather than printing them', () => {
    for (const providerTax of [
      { ratePercent: -1, baseMinor: 100, amountMinor: 1 },
      { ratePercent: 10, baseMinor: 1.5, amountMinor: 1 },
      { ratePercent: 10, baseMinor: 100, amountMinor: -1 },
    ]) {
      const line = taxLine({ providerTax })
      expect(line.ok && line.assessed).toBe(false)
    }
  })

  it('never rewrites an issued invoice when the address changes', () => {
    expect(taxChangeEffect()).toEqual({
      rewritesIssuedInvoices: false,
      appliesFrom: 'next-issue',
      pastChangesPath: 'invoice-corrections',
    })
  })
})

describe('one-off charges', () => {
  it('makes a line with a one-time marker and refuses an empty description or a zero amount', () => {
    const line = makeOneOffLine({ description: ' Onboarding call ', amountMinor: 5_000 })
    expect(line.description).toBe('Onboarding call')
    expect(line.period).toBe('one-time')
    expect(isOneOff(line)).toBe(true)
    expect(() => makeOneOffLine({ description: '   ', amountMinor: 100 })).toThrow(RangeError)
    expect(() => makeOneOffLine({ description: 'x', amountMinor: 0 })).toThrow(RangeError)
  })

  it('keeps the one-off out of the recurring total and in its own total', () => {
    const recurring = {
      description: 'Plan',
      quantity: 1,
      unit: 'month',
      amountMinor: 2_000,
      period: { start: '2026-01-01', end: '2026-02-01' },
    }
    const oneOff = makeOneOffLine({ description: 'Setup', amountMinor: 500 })
    expect(recurringTotalMinor([recurring, oneOff])).toBe(2_000)
    expect(oneOffTotalMinor([recurring, oneOff])).toBe(500)
    expect(carriedToNextInvoice([recurring, oneOff])).toEqual([recurring])
  })

  it('refuses a one-off from outside the team, and one with no reason or no placement', () => {
    const base = {
      workspaceId: 'ws-1',
      description: 'Setup',
      amountMinor: 500,
      reason: 'agreed in writing',
      placement: 'own-invoice' as const,
    }
    expect(decideOneOffAct({ ...base, actorIsTeam: false }).ok).toBe(false)
    expect(decideOneOffAct({ ...base, actorIsTeam: true, reason: '  ' }).ok).toBe(false)
    expect(decideOneOffAct({ ...base, actorIsTeam: true, placement: null }).ok).toBe(false)
    const ok = decideOneOffAct({ ...base, actorIsTeam: true })
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.recurs).toBe(false)
    expect(ok.changesEntitlements).toBe(false)
    expect(ok.ledgerRow).toEqual({ kind: 'one-time-charge' })
  })
})
