import { describe, expect, it } from 'vitest'
import {
  decideApproveRefund,
  decideFileRefundRequest,
  decideRefuseRefund,
  mayRetryRefund,
  type RefundRequestRecord,
} from '../src/billing/refund-request'
import {
  applyCode,
  canEditCode,
  decideRevoke,
  missingIssueTerms,
  priceAfterRemoval,
  priceWithCode,
  validatePromo,
  type PromoCode,
} from '../src/billing/promo-code'
import {
  TRIAL_NO_SURPRISE_FACTS,
  nextTrialReminder,
  reminderAt,
  trialMail,
} from '../src/billing/trial-reminders'

const inv = { id: 'i1', payState: 'paid' as const, chargedMinor: 5000 }
const rec = (over: Partial<RefundRequestRecord> = {}): RefundRequestRecord => ({
  id: 'r1',
  invoiceId: 'i1',
  state: 'open',
  reason: 'charged twice',
  requestedMinor: null,
  ...over,
})

describe('filing a refund request (RFD-001)', () => {
  const file = (over: Partial<Parameters<typeof decideFileRefundRequest>[0]> = {}) =>
    decideFileRefundRequest({
      invoice: inv,
      existing: [],
      reason: 'charged twice',
      requestedMinor: null,
      ...over,
    })
  it('accepts a paid or hand-settled invoice with a reason and audits it', () => {
    expect(file()).toEqual({ ok: true, audit: true })
    expect(file({ invoice: { ...inv, payState: 'hand-settled' } }).ok).toBe(true)
  })
  it('refuses unpaid and void invoices, an empty reason, and a partial over the charge', () => {
    expect(file({ invoice: { ...inv, payState: 'unpaid' } }).ok).toBe(false)
    expect(file({ invoice: { ...inv, payState: 'void' } }).ok).toBe(false)
    expect(file({ reason: '   ' }).ok).toBe(false)
    expect(file({ requestedMinor: 5001 }).ok).toBe(false)
    expect(file({ requestedMinor: 0 }).ok).toBe(false)
    expect(file({ requestedMinor: 2500 }).ok).toBe(true)
  })
  it('refuses an invoice credited to zero, which this file could not even name before', () => {
    // `credited-zero` is `payment-links`' state, and it compiles here only because the two
    // declarations of `InvoicePayState` are one type now.
    expect(file({ invoice: { ...inv, payState: 'credited-zero' } }).ok).toBe(false)
  })
  it('refuses a second open request and names the open one', () => {
    const r = file({ existing: [rec()] })
    expect(r.ok === false && r.reason).toMatch(/r1/)
  })
  it('allows a re-ask after a refusal only with a new reason', () => {
    const refused = [rec({ state: 'refused' })]
    expect(file({ existing: refused, reason: 'Charged Twice' }).ok).toBe(false)
    expect(file({ existing: refused, reason: 'duplicate of invoice i0' }).ok).toBe(true)
  })
})

describe('approving a refund (RFD-002)', () => {
  const ok = (over: Partial<Parameters<typeof decideApproveRefund>[0]> = {}) =>
    decideApproveRefund({
      request: rec(),
      invoice: { payState: 'paid', chargedMinor: 5000, alreadyRefundedMinor: 0 },
      approvedMinor: null,
      ...over,
    })
  it('refunds the full charge once with an idempotency key and appends a ledger row', () => {
    expect(ok()).toMatchObject({
      ok: true,
      refundMinor: 5000,
      partial: false,
      providerStep: true,
      newInvoiceState: 'refunded',
      idempotencyKey: 'refund:i1:r1',
      ledgerRow: { kind: 'refund', amountMinor: -5000 },
      touchesSubscription: false,
      touchesDocument: false,
    })
  })
  it('handles a partial amount and never more than what is left', () => {
    expect(ok({ approvedMinor: 2000 })).toMatchObject({
      refundMinor: 2000,
      partial: true,
      newInvoiceState: 'partially-refunded',
    })
    expect(ok({ approvedMinor: 5001 }).ok).toBe(false)
    expect(
      ok({
        invoice: { payState: 'paid', chargedMinor: 5000, alreadyRefundedMinor: 4000 },
        approvedMinor: 1500,
      }).ok,
    ).toBe(false)
  })
  it('a second refund that clears the remainder is the full refund, not a partial one', () => {
    expect(
      ok({
        invoice: { payState: 'paid', chargedMinor: 5000, alreadyRefundedMinor: 4000 },
        approvedMinor: 1000,
      }),
    ).toMatchObject({ refundMinor: 1000, partial: false, newInvoiceState: 'refunded' })
  })
  it('needs no provider step for a hand-settled invoice, and only an open request can be approved', () => {
    expect(
      ok({ invoice: { payState: 'hand-settled', chargedMinor: 5000, alreadyRefundedMinor: 0 } }),
    ).toMatchObject({ providerStep: false })
    expect(ok({ request: rec({ state: 'approved' }) }).ok).toBe(false)
  })
  it('retries only on stated transient failures', () => {
    expect(mayRetryRefund('timeout')).toBe(true)
    expect(mayRetryRefund('card-declined')).toBe(false)
  })
})

describe('refusing a refund (RFD-003)', () => {
  it('needs a reason, notifies the billing contact and leaves the invoice alone', () => {
    expect(decideRefuseRefund({ request: rec(), reason: 'outside the policy window' })).toEqual({
      ok: true,
      audit: true,
      notify: 'billing-contact',
      invoiceUnchanged: true,
      keepsRecord: true,
    })
    expect(decideRefuseRefund({ request: rec(), reason: ' ' }).ok).toBe(false)
    expect(decideRefuseRefund({ request: rec({ state: 'refused' }), reason: 'x' }).ok).toBe(false)
  })
})

const promo = (over: Partial<PromoCode> = {}): PromoCode => ({
  code: 'SPRING10',
  offer: { kind: 'percent', percent: 10 },
  eligiblePlans: ['pro'],
  expiresAt: '2026-12-31T00:00:00.000Z',
  perCustomerLimit: 1,
  totalLimit: 100,
  redemptions: 0,
  revokedAt: null,
  revokedReason: null,
  ...over,
})
const ctx = { planId: 'pro', now: '2026-06-01T00:00:00.000Z', customerRedemptions: 0 }

describe('validating a promo code (PCM-001)', () => {
  it('accepts a good code', () => {
    expect(validatePromo(promo(), ctx)).toEqual({ ok: true })
  })
  it('gives each failure its own stated reason', () => {
    const r = (code: PromoCode | null, c = ctx) => {
      const v = validatePromo(code, c)
      return v.ok ? 'ok' : v.refusal
    }
    expect(r(null)).toBe('unknown')
    expect(r(promo({ revokedAt: '2026-05-01T00:00:00Z', revokedReason: 'leak' }))).toBe('revoked')
    expect(r(promo({ expiresAt: '2026-05-01T00:00:00Z' }))).toBe('expired')
    expect(r(promo(), { ...ctx, planId: 'free' })).toBe('ineligible-plan')
    expect(r(promo(), { ...ctx, customerRedemptions: 1 })).toBe('customer-limit')
    expect(r(promo({ redemptions: 100 }))).toBe('exhausted')
  })
})

describe('pricing with a code (PCM-001 rule 3, PCM-002)', () => {
  it('shows gross, discount and net as three figures naming the code', () => {
    expect(priceWithCode(4800, promo())).toEqual({
      grossMinor: 4800,
      discountMinor: 480,
      netMinor: 4320,
      code: 'SPRING10',
      freePeriodsLeft: undefined,
    })
    expect(
      priceWithCode(4800, promo({ offer: { kind: 'fixed', amountMinor: 9999 } })).netMinor,
    ).toBe(0)
  })
  it('runs a free period for exactly its length, then the normal price', () => {
    const c = promo({ offer: { kind: 'free-period', periods: 3 } })
    expect([0, 1, 2, 3].map((i) => priceWithCode(4800, c, i).netMinor)).toEqual([0, 0, 0, 4800])
  })
  it('replaces rather than stacks, and a removal returns the true price', () => {
    const a = { code: 'A' }
    expect(applyCode(a, { code: 'B' })).toEqual({ active: { code: 'B' }, replaced: a })
    expect(applyCode(a, { code: 'A' }).replaced).toBeNull()
    expect(priceAfterRemoval(4800)).toMatchObject({ netMinor: 4800, code: null })
  })
})

describe('issuing and revoking codes (PCM-003)', () => {
  it('lists the terms missing at issue', () => {
    expect(
      missingIssueTerms({
        code: 'X',
        offer: null,
        eligiblePlans: [],
        perCustomerLimit: null,
        expiresAt: null,
        issuedBy: null,
      }),
    ).toEqual(['offer', 'eligiblePlans', 'perCustomerLimit', 'expiresAt', 'issuedBy'])
  })
  it('freezes a redeemed code and revokes an unused one with a reason', () => {
    expect(canEditCode({ redemptions: 0 })).toBe(true)
    expect(canEditCode({ redemptions: 1 })).toBe(false)
    expect(decideRevoke(promo(), 'leaked').ok).toBe(true)
    expect(decideRevoke(promo(), '').ok).toBe(false)
    expect(decideRevoke(promo({ revokedAt: 'x' }), 'again').ok).toBe(false)
  })
})

describe('trial reminders (TRI-003)', () => {
  const s = {
    startedAt: '2026-06-01T00:00:00.000Z',
    endsAt: '2026-06-15T00:00:00.000Z',
    sent: [] as const,
    subscribed: false,
  }
  it('sends midway, then before the end, to the billing contact, and never a third', () => {
    expect(reminderAt(s, 'midway')).toBe('2026-06-08T00:00:00.000Z')
    expect(reminderAt(s, 'before-end')).toBe('2026-06-12T00:00:00.000Z')
    expect(nextTrialReminder(s, '2026-06-05T00:00:00.000Z')).toMatchObject({ send: false })
    expect(nextTrialReminder(s, '2026-06-09T00:00:00.000Z')).toEqual({
      send: true,
      kind: 'midway',
      audience: 'billing-contact',
    })
    expect(nextTrialReminder({ ...s, sent: ['midway'] }, '2026-06-09T00:00:00.000Z').send).toBe(
      false,
    )
    expect(nextTrialReminder({ ...s, sent: ['midway'] }, '2026-06-13T00:00:00.000Z')).toMatchObject(
      { send: true, kind: 'before-end' },
    )
    expect(
      nextTrialReminder({ ...s, sent: ['midway', 'before-end'] }, '2026-06-14T00:00:00.000Z').send,
    ).toBe(false)
  })
  it('sends one mail, not two, when the midway one was missed', () => {
    expect(nextTrialReminder(s, '2026-06-13T00:00:00.000Z')).toMatchObject({
      send: true,
      kind: 'before-end',
    })
  })
  it('stops the moment the workspace subscribes, and after the end', () => {
    expect(nextTrialReminder({ ...s, subscribed: true }, '2026-06-09T00:00:00.000Z').send).toBe(
      false,
    )
    expect(nextTrialReminder(s, '2026-06-15T00:00:00.000Z').send).toBe(false)
  })
  it('states the date, the plan and the two no-surprise facts', () => {
    expect(trialMail({ endsAt: s.endsAt, planName: 'Pro' })).toEqual({
      endsAt: s.endsAt,
      planName: 'Pro',
      facts: TRIAL_NO_SURPRISE_FACTS,
    })
  })
})
