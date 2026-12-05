import { describe, expect, it } from 'vitest'
import {
  PRICE_NOTICE_DAYS,
  effectiveFrom,
  firstAffectedRenewal,
  missingNoticeFields,
  priceForCharge,
  showUpcomingPriceLine,
} from '../src/billing/price-change'

const rise = { announcedAt: '2026-01-01T00:00:00.000Z', oldMinor: 1000, newMinor: 1200 }
const drop = { announcedAt: '2026-01-01T00:00:00.000Z', oldMinor: 1200, newMinor: 1000 }

describe('the notice period (PCN-001)', () => {
  it('is announcement plus the stated days for a rise, at once for a drop', () => {
    expect(effectiveFrom(rise)).toBe('2026-01-31T00:00:00.000Z')
    expect(PRICE_NOTICE_DAYS).toBe(30)
    expect(effectiveFrom(drop)).toBe(drop.announcedAt)
  })
  it('walks a workspace from announcement through the boundary renewal', () => {
    const renewals = [
      '2026-01-15T00:00:00.000Z',
      '2026-02-15T00:00:00.000Z',
      '2026-03-15T00:00:00.000Z',
    ]
    expect(firstAffectedRenewal(rise, renewals)).toBe('2026-02-15T00:00:00.000Z')
    const at = (r: string) => priceForCharge(rise, { at: r, kind: 'renewal' })
    expect(at('2026-01-15T00:00:00.000Z')).toBe(1000) // inside the notice: old price
    expect(at('2026-02-15T00:00:00.000Z')).toBe(1200)
    expect(at('2025-12-15T00:00:00.000Z')).toBe(1000) // before the announcement
  })
  it('puts an annual plan at its next annual renewal, not mid-year', () => {
    expect(firstAffectedRenewal(rise, ['2026-09-01T00:00:00.000Z'])).toBe(
      '2026-09-01T00:00:00.000Z',
    )
    expect(priceForCharge(rise, { at: '2026-09-01T00:00:00.000Z', kind: 'renewal' })).toBe(1200)
  })
  it('charges a new or returning subscription the new price from the announcement', () => {
    expect(priceForCharge(rise, { at: '2026-01-02T00:00:00.000Z', kind: 'new-subscription' })).toBe(
      1200,
    )
  })
  it('applies a drop at the next renewal', () => {
    expect(firstAffectedRenewal(drop, ['2026-01-10T00:00:00.000Z'])).toBe(
      '2026-01-10T00:00:00.000Z',
    )
    expect(priceForCharge(drop, { at: '2026-01-10T00:00:00.000Z', kind: 'renewal' })).toBe(1000)
  })
  it('lists a notice missing its fields', () => {
    expect(
      missingNoticeFields({
        plan: 'Pro',
        oldMinor: 1,
        newMinor: 2,
        currency: 'USD',
        effectiveAt: 'x',
      }),
    ).toEqual(['cancelUrl'])
  })
})

describe('the upcoming-price line (PCN-002)', () => {
  const base = {
    isBillingContact: true,
    now: '2026-01-10T00:00:00.000Z',
    change: rise,
    firstAffected: '2026-02-15T00:00:00.000Z',
    chargedAtNewPrice: false,
    cancellationEffectiveAt: null,
  }
  it('shows through the notice period to billing contacts only', () => {
    expect(showUpcomingPriceLine(base)).toBe(true)
    expect(showUpcomingPriceLine({ ...base, isBillingContact: false })).toBe(false)
  })
  it('disappears after the first charge at the new price', () => {
    expect(showUpcomingPriceLine({ ...base, chargedAtNewPrice: true })).toBe(false)
  })
  it('stays until a scheduled cancellation takes effect', () => {
    const c = { ...base, cancellationEffectiveAt: '2026-02-01T00:00:00.000Z' }
    expect(showUpcomingPriceLine(c)).toBe(true)
    expect(showUpcomingPriceLine({ ...c, now: '2026-02-02T00:00:00.000Z' })).toBe(false)
  })
})
