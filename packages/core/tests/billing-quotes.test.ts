/**
 * A written quote before anyone subscribes (QTE-001 to QTE-003, spec 15.65).
 *
 * The rules are the whole feature: a quote that defaulted a missing field, priced itself from
 * nothing, or expired a day early would each look correct on a screen. Each test below is one of
 * those, plus the two facts the document has to carry - the day it was issued and the day it stops
 * being acceptable - and the refusals a reader meets as catalog keys rather than English sentences.
 */
import { describe, expect, it } from 'vitest'
import {
  QUOTE_EXPIRY_DAYS,
  decideQuoteAcceptance,
  issueQuote,
  quoteState,
  validateQuoteRequest,
} from '../src/billing/quotes'

const request = { plan: 'team', seats: 3, period: 'monthly' as const }
const pricedAt = {
  currency: 'USD',
  lines: [
    { label: 'Team, monthly', amountMinor: 1200 },
    { label: 'Tax', amountMinor: 100 },
  ],
}

describe('the request a quote is issued from', () => {
  it('refuses each of the three missing choices and names the one', () => {
    expect(validateQuoteRequest({ plan: '  ', seats: 3, period: 'monthly' })).toMatchObject({
      ok: false,
      reason: { key: 'billing.quote.refusal.plan' },
    })
    expect(validateQuoteRequest({ plan: 'team', seats: null, period: 'monthly' })).toMatchObject({
      ok: false,
      reason: { key: 'billing.quote.refusal.seats' },
    })
    expect(validateQuoteRequest({ plan: 'team', seats: 0, period: 'monthly' })).toMatchObject({
      ok: false,
      reason: { key: 'billing.quote.refusal.seats' },
    })
    expect(validateQuoteRequest({ plan: 'team', seats: 3, period: 'weekly' })).toMatchObject({
      ok: false,
      reason: { key: 'billing.quote.refusal.period' },
    })
  })

  it('takes the request it is given, trimmed, without inventing a field', () => {
    expect(validateQuoteRequest({ plan: ' team ', seats: 3, period: 'annual' })).toEqual({
      ok: true,
      request: { plan: 'team', seats: 3, period: 'annual' },
    })
  })
})

describe('the document a quote is', () => {
  it('carries the day it was issued, the day it expires and the total', () => {
    const issued = issueQuote({ request, pricedAt, issuedOn: '2026-12-08' })
    expect(issued.ok).toBe(true)
    if (!issued.ok) return
    expect(issued.document).toMatchObject({
      kind: 'quote',
      currency: 'USD',
      totalMinor: 1300,
      issuedOn: '2026-12-08',
      expiresOn: '2027-01-07',
      chargesNothing: true,
      startsNothing: true,
    })
    expect(issued.document.statement).toEqual({
      key: 'billing.quote.statement',
      params: { date: '2027-01-07' },
    })
    expect(issued.event).toBe('quote.issued')
    expect(issued.mail.to).toBe('billing-contact')
  })

  it('uses the stated expiry when the caller states one', () => {
    const issued = issueQuote({ request, pricedAt, issuedOn: '2026-12-08', expiryDays: 10 })
    if (!issued.ok) throw new Error('expected the quote to issue')
    expect(issued.document.expiresOn).toBe('2026-12-18')
    expect(QUOTE_EXPIRY_DAYS).toBe(30)
  })

  it('refuses to price a quote from nothing rather than issuing a zero quote', () => {
    const issued = issueQuote({
      request,
      pricedAt: { currency: 'USD', lines: [] },
      issuedOn: '2026-12-08',
    })
    expect(issued).toMatchObject({ ok: false, reason: { key: 'billing.quote.refusal.no-prices' } })
  })

  it('refuses a line whose amount is not a whole number of minor units', () => {
    const issued = issueQuote({
      request,
      pricedAt: { currency: 'USD', lines: [{ label: 'Team, monthly', amountMinor: 12.5 }] },
      issuedOn: '2026-12-08',
    })
    expect(issued).toMatchObject({
      ok: false,
      reason: { key: 'billing.quote.refusal.line', params: { label: 'Team, monthly' } },
    })
  })
})

describe('the state a quote is in today', () => {
  it('keeps the expiry day itself open and expires the day after', () => {
    expect(quoteState({ accepted: false, expiresOn: '2026-12-30', today: '2026-12-30' })).toBe('open')
    expect(quoteState({ accepted: false, expiresOn: '2026-12-30', today: '2026-12-31' })).toBe(
      'expired',
    )
    expect(quoteState({ accepted: true, expiresOn: '2026-12-30', today: '2027-06-01' })).toBe(
      'accepted',
    )
  })

  it('accepts an open quote and says it charges nothing on acceptance', () => {
    expect(decideQuoteAcceptance({ state: 'open', plan: 'team', seats: 3 })).toEqual({
      ok: true,
      startsSubscription: true,
      chargesOnAcceptance: false,
      carriesQuotedPrices: true,
    })
  })

  it('refuses an expired quote, a second acceptance, and a seat count below one', () => {
    expect(decideQuoteAcceptance({ state: 'expired', plan: 'team', seats: 3 })).toMatchObject({
      ok: false,
      reason: { key: 'billing.quote.refusal.expired' },
    })
    expect(decideQuoteAcceptance({ state: 'accepted', plan: 'team', seats: 3 })).toMatchObject({
      ok: false,
      reason: { key: 'billing.quote.refusal.already-accepted' },
    })
    expect(decideQuoteAcceptance({ state: 'open', plan: 'team', seats: 0 })).toMatchObject({
      ok: false,
      reason: { key: 'billing.quote.refusal.seats' },
    })
  })
})
