/**
 * The acts on the billing screen: the card, the period, the pause, the currency, the void, the
 * dispute and the retention period (PMT-001 to PMT-003, BPR-001 to BPR-003, BIL-004, BIL-005,
 * VOD-001 to VOD-003, DSP-001, RET-001).
 *
 * These are the gates the screen must not get around: whose word a card row repeats, what a switch
 * shows before the confirm, what a pause cannot outrun, when a void is refused, that a dispute comes
 * from the provider's event and not from a button, and that a retention period cannot be shortened
 * silently.
 */
import { describe, expect, it } from 'vitest'
import {
  METHOD_NEVER_SHOWS,
  METHOD_PROVENANCE_NOTE,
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
import { annualToMonthlyNote, decidePeriodSwitch } from '../src/billing/billing-period'
import {
  decidePause,
  decideResume,
  pauseOffer,
  PAUSE_UNSUPPORTED_NOTE,
} from '../src/billing/pause-subscription'
import {
  currencyChangeBoundaries,
  currencyWindowNote,
  decideCurrencyChange,
} from '../src/billing/currency-change'
import { decideVoid } from '../src/billing/void-invoice'
import { closeDispute, evidencePlan, openDispute } from '../src/billing/dispute'
import {
  decideRetentionPeriodChange,
  keepUntil,
  retentionMaySelect,
  workspaceDeletionEffect,
} from '../src/billing/billing-retention'

const card: MethodDisplay = {
  providerName: 'provider',
  brand: 'Visa',
  last4: '4242',
  expMonth: 4,
  expYear: 2027,
}

describe('payment method', () => {
  it('shows the provider description and names the fields it never shows', () => {
    const row = methodRow(card)
    expect(row.present).toBe(true)
    expect(row.line).toBe('Visa ending 4242, expires 04/2027')
    expect(row.note).toBe(METHOD_PROVENANCE_NOTE)
    expect(row.neverShows).toEqual(METHOD_NEVER_SHOWS)
    expect(methodRow(null).line).toBe('No payment method on file.')
  })

  it('audits a completed change and mails the billing contact once', () => {
    const decision = completeMethodChange({
      previous: card,
      next: { ...card, last4: '1111' },
      actorId: 'member-1',
      at: '2026-03-01T10:00:00.000Z',
    })
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.method.last4).toBe('1111')
    expect(decision.audit.action).toBe('billing.payment_method.changed')
    expect(decision.confirmationMail).toEqual({
      to: 'billing_contact',
      kind: 'payment_method_changed',
    })
  })

  it('refuses a provider description without exactly four last digits', () => {
    const decision = completeMethodChange({
      previous: card,
      next: { ...card, last4: '424' },
      actorId: 'member-1',
      at: '2026-03-01T10:00:00.000Z',
    })
    expect(decision.ok).toBe(false)
  })

  it('leaves the working card in place when a change is abandoned', () => {
    const abandoned = abandonMethodChange({ previous: card, at: '2026-03-01T10:00:00.000Z' })
    expect(abandoned.method).toBe(card)
    expect(abandoned.note).toContain('previous method is still the one on file')
  })

  it('warns inside the expiry lead time and not before it', () => {
    expect(expiryState(card, '2027-03-15T00:00:00.000Z').warning).toBe(true)
    expect(expiryState(card, '2026-01-01T00:00:00.000Z').warning).toBe(false)
    expect(expiryState(null, '2027-03-15T00:00:00.000Z').warning).toBe(false)
  })

  it('opens the change in the provider flow and never predicts a charge', () => {
    expect(beginMethodChange('ws-1')).toEqual({
      providerFlow: true,
      returnPath: '/workspaces/ws-1/billing',
    })
    expect(predictsChargeOutcome()).toBe(false)
    const failure = chargeFailureState({
      providerWords: 'card declined',
      retriesSoFar: 0,
      alreadyMailed: false,
      dismissible: true,
    })
    expect(failure.banner).toContain('card declined')
    expect(failure.mail).toBe(true)
    expect(failure.locksNothing).toBe(true)
  })

  it('refuses to remove the only method while a subscription needs one', () => {
    expect(removeMethod({ hasActiveSubscription: true, otherMethodsRemain: false }).allowed).toBe(
      false,
    )
    expect(removeMethod({ hasActiveSubscription: true, otherMethodsRemain: true }).allowed).toBe(
      true,
    )
    expect(removeMethod({ hasActiveSubscription: false, otherMethodsRemain: false }).allowed).toBe(
      true,
    )
  })
})

describe('billing period', () => {
  const base = {
    actorRole: 'owner' as const,
    actorId: 'owner-1',
    actorIsBillingContact: false,
    from: 'monthly' as const,
    to: 'annual' as const,
    newAmountMinor: 120_000,
    currency: 'USD',
    newPeriodStartsOn: '2026-04-01',
    proration: { creditMinor: 4_000, chargeMinor: 120_000, annualRemainderNote: null },
  }

  it('shows the credit and the annual charge as two lines, never one merged number', () => {
    const decision = decidePeriodSwitch(base)
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.panel.lines).toEqual([
      { label: 'Credit for unused monthly time', amountMinor: 4_000, direction: 'credit' },
      { label: 'Annual charge', amountMinor: 120_000, direction: 'charge' },
    ])
    expect(decision.panel.planUnchanged).toBe(true)
    expect(decision.panel.recomputesProration).toBe(false)
    expect(decision.notifiesBillingContact).toBe(true)
  })

  it('refuses a member who is not billing, the same period, and a missing price', () => {
    expect(decidePeriodSwitch({ ...base, actorRole: 'member' }).ok).toBe(false)
    expect(decidePeriodSwitch({ ...base, actorRole: 'admin' }).ok).toBe(false)
    expect(decidePeriodSwitch({ ...base, to: 'monthly' }).ok).toBe(false)
    expect(decidePeriodSwitch({ ...base, newAmountMinor: 0 }).ok).toBe(false)
  })

  it('states the annual remainder in words when going back to monthly', () => {
    expect(annualToMonthlyNote({ annualRemainderNote: null })).toContain('billing provider')
    expect(annualToMonthlyNote({ annualRemainderNote: 'You lose the last two months.' })).toBe(
      'You lose the last two months.',
    )
  })
})

describe('pausing', () => {
  it('offers nothing, with the reason, when the provider has no pausing', () => {
    expect(pauseOffer({ providerSupportsPause: false })).toEqual({
      offerControl: false,
      note: PAUSE_UNSUPPORTED_NOTE,
    })
    const decision = decidePause({
      providerSupportsPause: false,
      today: '2026-03-01',
      resumeOn: '2026-04-01',
      providerMaxPauseDays: 30,
      resumesAmountMinor: 2_000,
    })
    expect(decision.ok).toBe(false)
  })

  it('refuses a resume date in the past and one past the provider maximum', () => {
    const base = {
      providerSupportsPause: true,
      today: '2026-03-01',
      resumeOn: '2026-04-01',
      providerMaxPauseDays: 60,
      resumesAmountMinor: 2_000,
    }
    expect(decidePause({ ...base, resumeOn: '2026-02-01' }).ok).toBe(false)
    expect(decidePause({ ...base, resumeOn: '2026-06-01' }).ok).toBe(false)
    const ok = decidePause(base)
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.limitsWhilePaused).toBe('free')
    expect(ok.retentionKeepsOwnSchedule).toBe(true)
    expect(ok.reminder.to).toBe('billing-contact')
  })

  it('ends a pause early without a proration claim', () => {
    const resumed = decideResume({
      paused: true,
      resumeOn: '2026-05-01',
      today: '2026-03-20',
      providerProrates: false,
    })
    expect(resumed.ok).toBe(true)
  })
})

describe('billing currency', () => {
  const base = {
    actorIsOwner: true,
    currentCurrency: 'USD',
    nextCurrency: 'EGP',
    supportedCurrencies: ['USD', 'EGP'],
    priceInNewCurrencyMinor: 900_000,
    today: '2026-03-01',
    lastChangeOn: null,
    nextRenewalOn: '2026-04-01',
  }

  it('changes at the next renewal, from the price book, without converting', () => {
    const decision = decideCurrencyChange(base)
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.effectiveOn).toBe('2026-04-01')
    expect(decision.appliesToIssuedInvoices).toBe(false)
    expect(decision.convertedFromOldCurrency).toBe(false)
    expect(decision.priceSource).toBe('current-price-book')
  })

  it('refuses a second change inside the window, an unsupported currency and a missing price', () => {
    expect(decideCurrencyChange({ ...base, lastChangeOn: '2026-02-01' }).ok).toBe(false)
    expect(decideCurrencyChange({ ...base, nextCurrency: 'JPY' }).ok).toBe(false)
    expect(decideCurrencyChange({ ...base, priceInNewCurrencyMinor: null }).ok).toBe(false)
    expect(decideCurrencyChange({ ...base, actorIsOwner: false }).ok).toBe(false)
  })

  it('states the window and the boundaries the screen repeats', () => {
    expect(currencyWindowNote({ lastChangeOn: null })).toContain('once every 12 months')
    expect(currencyWindowNote({ lastChangeOn: '2026-02-01' })).toContain('2027-02-01')
    expect(currencyChangeBoundaries()).toEqual({
      changesIssuedInvoices: false,
      changesBillingTimezone: false,
      changesMidPeriod: false,
    })
  })
})

describe('voiding an invoice', () => {
  const base = {
    actorIsOwner: true,
    reauthenticated: true,
    invoice: { number: 'LH-2026-000001', payState: 'unpaid' as const, hasAnySettlement: false },
    attemptInFlight: false,
    openRefundRequestId: null,
    reason: 'duplicate issue',
  }

  it('keeps the document, consumes the number and tells the billing contact', () => {
    const decision = decideVoid(base)
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.documentMark).toBe('VOID')
    expect(decision.numberConsumed).toBe(true)
    expect(decision.mail.audience).toBe('billing-contact')
  })

  it('refuses a paid invoice, a void without a reason, and one that is already void', () => {
    expect(decideVoid({ ...base, invoice: { ...base.invoice, payState: 'paid' } }).ok).toBe(false)
    expect(decideVoid({ ...base, reason: '  ' }).ok).toBe(false)
    expect(decideVoid({ ...base, invoice: { ...base.invoice, payState: 'void' } }).ok).toBe(false)
    expect(decideVoid({ ...base, attemptInFlight: true }).ok).toBe(false)
    expect(decideVoid({ ...base, openRefundRequestId: 'ref-9' }).ok).toBe(false)
    expect(decideVoid({ ...base, reauthenticated: false }).ok).toBe(false)
  })
})

describe('disputes', () => {
  const base = {
    source: 'provider' as const,
    providerEventId: 'evt_1',
    chargeReference: 'ch_1',
    amountMinor: 5_000,
    currency: 'USD',
    reasonCategory: 'fraudulent',
    invoiceNumber: 'LH-2026-000001',
    openedOn: '2026-03-01',
    evidenceDeadlineOn: '2026-03-20',
    openDisputeCount: 0,
    refundOrCreditInFlight: false,
  }

  it('is opened by the provider event, with its deadline shown on the billing screen', () => {
    const decision = openDispute(base)
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.evidence.shownOnBillingScreen).toBe(true)
    expect(decision.notice.once).toBe(true)
    expect(decision.entitlementsContinue).toBe(true)
    expect(decision.amountClawedBack).toBe(false)
  })

  it('refuses a dispute opened by hand', () => {
    expect(openDispute({ ...base, source: 'support' }).ok).toBe(false)
    expect(openDispute({ ...base, providerEventId: null }).ok).toBe(false)
  })

  it('settles the money honestly when it closes', () => {
    const lost = closeDispute({ state: 'open', outcome: 'lost', creditNoteAlreadyIssued: false })
    expect(lost.ok && lost.money).toBe('charge-reversed')
    const lostWithNote = closeDispute({
      state: 'open',
      outcome: 'lost',
      creditNoteAlreadyIssued: true,
    })
    expect(lostWithNote.ok && lostWithNote.money).toBe('charge-reversed-with-credit-note')
    const won = closeDispute({ state: 'open', outcome: 'won', creditNoteAlreadyIssued: false })
    expect(won.ok && won.money).toBe('charge-stands')
    expect(closeDispute({ state: 'won', outcome: 'won', creditNoteAlreadyIssued: false }).ok).toBe(
      false,
    )
  })

  it('asks the owner for nothing it already has, and reconciles a refund first', () => {
    const plan = evidencePlan({ refundOrCreditInFlight: true })
    expect(plan.askOwnerFor).toEqual([])
    expect(plan.blockUntilReconciled).toBe(true)
    expect(plan.fromOurselves).toContain('the issued invoice')
  })
})

describe('billing record retention', () => {
  it('computes the day a record may be removed', () => {
    const kept = keepUntil({
      issuedOn: '2026-03-01',
      period: { years: 7, sourceNote: 'EG VAT law art. 79' },
    })
    expect(kept.ok).toBe(true)
    if (!kept.ok) return
    expect(kept.keepUntil).toBe('2033-03-01')
    expect(keepUntil({ issuedOn: '2026-3-1', period: { years: 7, sourceNote: 'x' } }).ok).toBe(
      false,
    )
    expect(keepUntil({ issuedOn: '2026-03-01', period: { years: 0, sourceNote: 'x' } }).ok).toBe(
      false,
    )
  })

  it('refuses a retention change with no source note or by someone who cannot edit the config', () => {
    expect(
      decideRetentionPeriodChange({
        actorCanEditConfig: true,
        currentYears: 7,
        nextYears: 10,
        sourceNote: 'board decision',
      }).ok,
    ).toBe(true)
    expect(
      decideRetentionPeriodChange({
        actorCanEditConfig: false,
        currentYears: 7,
        nextYears: 10,
        sourceNote: 'board decision',
      }).ok,
    ).toBe(false)
    expect(
      decideRetentionPeriodChange({
        actorCanEditConfig: true,
        currentYears: 7,
        nextYears: 10,
        sourceNote: ' ',
      }).ok,
    ).toBe(false)
  })

  it('keeps billing records through a workspace deletion, and lets content be selected', () => {
    const deletion = workspaceDeletionEffect()
    expect(deletion.deletesBillingRecords).toBe(false)
    expect(deletion.deletesContentOnSchedule).toBe(true)
    expect(retentionMaySelect('invoice')).toBe(false)
    expect(retentionMaySelect('content')).toBe(true)
  })
})
