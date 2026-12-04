import { describe, expect, it } from 'vitest'
import {
  METHOD_EXPIRY_LEAD_DAYS,
  METHOD_NEVER_SHOWS,
  abandonMethodChange,
  beginMethodChange,
  chargeFailureState,
  completeMethodChange,
  expiryState,
  methodRow,
  predictsChargeOutcome,
  removeMethod,
  type MethodDisplay,
} from '../src/billing/payment-method'

const visa: MethodDisplay = {
  providerName: 'Stripe',
  brand: 'Visa',
  last4: '4242',
  expMonth: 7,
  expYear: 2026,
}

describe('the payment method on file (PMT-001 to PMT-003)', () => {
  it('shows only what the provider describes, and says so', () => {
    const row = methodRow(visa)
    expect(row.present).toBe(true)
    expect(row.line).toEqual({
      key: 'billing.records.method.stored',
      params: { brand: 'Visa', last4: '4242', expiry: '07/2026' },
    })
    expect(row.note).toContain('provider report')
    expect(row.neverShows).toBe(METHOD_NEVER_SHOWS)
    expect(row.neverShows).toContain('full number')
    expect(methodRow(null)).toMatchObject({
      present: false,
      line: { key: 'billing.records.method.none' },
    })
  })

  it('opens the provider flow rather than a card form of our own', () => {
    expect(beginMethodChange('w1')).toEqual({
      providerFlow: true,
      returnPath: '/workspaces/w1/billing',
    })
  })

  it('records a completed change and sends one confirmation', () => {
    const change = completeMethodChange({
      previous: null,
      next: { ...visa, last4: '1111' },
      actorId: 'u1',
      at: '2026-06-01T09:00:00Z',
    })
    if (!change.ok) throw new Error(change.reason)
    expect(change.method.last4).toBe('1111')
    expect(change.audit.action).toBe('billing.payment_method.changed')
    expect(change.confirmationMail).toEqual({
      to: 'billing_contact',
      kind: 'payment_method_changed',
    })
  })

  it('refuses a description that is not four last digits', () => {
    const change = completeMethodChange({
      previous: visa,
      next: { ...visa, last4: '42' },
      actorId: 'u1',
      at: '2026-06-01T09:00:00Z',
    })
    expect(change.ok).toBe(false)
  })

  it('keeps the old method when a change is abandoned', () => {
    const abandoned = abandonMethodChange({ previous: visa, at: '2026-06-01T09:00:00Z' })
    expect(abandoned.method).toBe(visa)
    expect(abandoned.note).toContain('previous method is still the one on file')
  })

  it('warns before the expiry month and mails once', () => {
    expect(METHOD_EXPIRY_LEAD_DAYS).toBe(30)
    const near = expiryState(visa, '2026-06-20T00:00:00Z')
    expect(near.warning).toBe(true)
    expect(near.mail).toBe(true)
    expect(near.banner).toContain('4242')
    const far = expiryState(visa, '2026-01-01T00:00:00Z')
    expect(far.warning).toBe(false)
    expect(far.mail).toBe(false)
  })

  it('shows a failed charge in the provider words, mails once and locks nothing', () => {
    const first = chargeFailureState({
      providerWords: 'insufficient funds',
      retriesSoFar: 0,
      alreadyMailed: false,
      dismissible: true,
    })
    expect(first.banner).toContain('insufficient funds')
    expect(first.mail).toBe(true)
    expect(first.locksNothing).toBe(true)
    expect(first.returnsWhileStateHolds).toBe(true)
    const laterRetry = chargeFailureState({
      providerWords: 'insufficient funds',
      retriesSoFar: 2,
      alreadyMailed: true,
      dismissible: true,
    })
    expect(laterRetry.mail).toBe(false)
  })

  it('refuses to drop the only method a subscription needs', () => {
    const refused = removeMethod({ hasActiveSubscription: true, otherMethodsRemain: false })
    expect(refused.allowed).toBe(false)
    expect(refused.reason).toContain('renewal fails')
    expect(removeMethod({ hasActiveSubscription: true, otherMethodsRemain: true }).allowed).toBe(
      true,
    )
    expect(removeMethod({ hasActiveSubscription: false, otherMethodsRemain: false }).allowed).toBe(
      true,
    )
  })

  it('never predicts whether a charge will succeed', () => {
    expect(predictsChargeOutcome()).toBe(false)
  })
})
