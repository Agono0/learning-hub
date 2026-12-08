/**
 * The quote screen has its words in both languages (QTE-001 to QTE-003, spec 15.65).
 *
 * `QuotesSection` is the first surface to paint these keys, and the rule module returns them as
 * `Message`s rather than sentences, so a key with no catalog entry reaches a workspace owner as
 * `billing.quote.refusal.plan`. This pins every key the section and the rule module name, in English
 * and in Arabic.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator, ensureCatalog } from '@learning-hub/core/i18n/index'
import { issueQuote, validateQuoteRequest } from '@learning-hub/core/billing/quotes'

const KEYS = [
  'billing.quote.title',
  'billing.quote.note',
  'billing.quote.empty',
  'billing.quote.plan',
  'billing.quote.seats',
  'billing.quote.period',
  'billing.quote.period.monthly',
  'billing.quote.period.annual',
  'billing.quote.line.label',
  'billing.quote.line.amount',
  'billing.quote.line.add',
  'billing.quote.issue',
  'billing.quote.accept',
  'billing.quote.expires',
  'billing.quote.owner-only',
  'billing.quote.state.open',
  'billing.quote.state.expired',
  'billing.quote.state.accepted',
  'billing.quote.statement',
  'billing.quote.refusal.plan',
  'billing.quote.refusal.seats',
  'billing.quote.refusal.period',
  'billing.quote.refusal.no-prices',
  'billing.quote.refusal.line',
  'billing.quote.refusal.expired',
  'billing.quote.refusal.already-accepted',
  'billing.quote.refusal.not-found',
] as const

describe('the quote screen copy', () => {
  it('resolves every key in English', () => {
    const t = createTranslator('en').t
    for (const key of KEYS) {
      expect(t(key), key).not.toBe(key)
    }
  })

  it('resolves every key in Arabic, translated rather than falling back', async () => {
    await ensureCatalog('ar')
    const en = createTranslator('en').t
    const ar = createTranslator('ar').t
    for (const key of KEYS) {
      expect(ar(key), key).not.toBe(key)
      expect(ar(key), key).not.toBe(en(key))
    }
  })

  it('renders the refusals the rule module returns, not the key', () => {
    const t = createTranslator('en').t
    const refused = validateQuoteRequest({ plan: '', seats: 1, period: 'monthly' })
    if (refused.ok) throw new Error('expected a refusal')
    expect(t(refused.reason.key)).toBe('Choose the plan the quote prices.')
    const issued = issueQuote({
      request: { plan: 'team', seats: 1, period: 'monthly' },
      pricedAt: { currency: 'USD', lines: [{ label: 'Team', amountMinor: 1200 }] },
      issuedOn: '2026-12-08',
    })
    if (!issued.ok) throw new Error('expected the quote to issue')
    expect(t(issued.document.statement.key, { date: '2027-01-07' })).toContain('2027-01-07')
  })
})
