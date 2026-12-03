import { describe, expect, it } from 'vitest'
import {
  MAX_PERCENT,
  attachDiscount,
  discountAmountMinor,
  endDiscount,
  ownerDiscountLine,
  type DiscountTerms,
} from '../src/billing/standing-discount'
import { applyLinkPayment, decidePaymentLink, linkVisibility } from '../src/billing/payment-links'
import {
  TERMS_MAX_CHARS,
  acceptanceRecordLimits,
  joinStep,
  recordAcceptance,
  recordDecline,
  setTerms,
  type WorkspaceTerms,
} from '../src/workspace/terms-acceptance'
import {
  CANCELLATION_REASONS,
  CANCELLATION_TEXT_MAX,
  cancelConfirmShape,
  decideCancellation,
  reasonReporting,
} from '../src/billing/cancellation-reason'

describe('a standing discount (DSC-001 to DSC-003)', () => {
  const terms: DiscountTerms = {
    kind: 'percent',
    value: 25,
    reason: 'nonprofit rate',
    endsAt: null,
  }

  it('needs a kind, a value, a reason and a sane end date, and is a team act', () => {
    const ok = attachDiscount({
      actorIsTeam: true,
      actorId: 't1',
      current: null,
      next: terms,
      today: '2026-06-01',
    })
    expect(ok).toMatchObject({
      ok: true,
      changesEntitlements: false,
      visibleToOwner: true,
      audit: { action: 'discount.attached', actorId: 't1' },
    })
    expect(
      attachDiscount({
        actorIsTeam: false,
        actorId: 'u1',
        current: null,
        next: terms,
        today: '2026-06-01',
      }).ok,
    ).toBe(false)
    expect(
      attachDiscount({
        actorIsTeam: true,
        actorId: 't1',
        current: null,
        next: { ...terms, reason: ' ' },
        today: '2026-06-01',
      }).ok,
    ).toBe(false)
    expect(
      attachDiscount({
        actorIsTeam: true,
        actorId: 't1',
        current: null,
        next: { ...terms, value: MAX_PERCENT + 1 },
        today: '2026-06-01',
      }).ok,
    ).toBe(false)
    expect(
      attachDiscount({
        actorIsTeam: true,
        actorId: 't1',
        current: null,
        next: { ...terms, endsAt: '2026-05-01' },
        today: '2026-06-01',
      }).ok,
    ).toBe(false)
  })

  it('replaces the one standing discount and records both', () => {
    const d = attachDiscount({
      actorIsTeam: true,
      actorId: 't1',
      current: terms,
      next: { kind: 'fixed', value: 5000, reason: 'grandfathered', endsAt: '2027-01-01' },
      today: '2026-06-01',
    })
    expect(d).toMatchObject({
      ok: true,
      replaces: terms,
      audit: { action: 'discount.replaced', replacedTerms: terms },
      event: 'discount.replaced',
    })
  })

  it('takes the discount off the net, never below zero, and stops at its end date', () => {
    expect(discountAmountMinor({ terms, netMinor: 1900, today: '2026-06-01' })).toMatchObject({
      amountMinor: 475,
    })
    expect(
      discountAmountMinor({
        terms: { kind: 'fixed', value: 5000, reason: 'x', endsAt: null },
        netMinor: 1900,
        today: '2026-06-01',
      }),
    ).toMatchObject({ amountMinor: 1900 })
    expect(discountAmountMinor({ terms: null, netMinor: 1900, today: '2026-06-01' }).active).toBe(
      false,
    )
    expect(
      discountAmountMinor({
        terms: { ...terms, endsAt: '2026-05-01' },
        netMinor: 1900,
        today: '2026-06-01',
      }).active,
    ).toBe(false)
  })

  it('shows the owner a plain line and ends forward only', () => {
    expect(ownerDiscountLine({ terms })).toBe('25% off: nonprofit rate, with no end date.')
    expect(ownerDiscountLine({ terms: null })).toBeNull()
    expect(
      endDiscount({
        actorIsTeam: true,
        actorId: 't1',
        current: terms,
        reason: 'rate withdrawn',
        today: '2026-06-01',
      }),
    ).toMatchObject({ ok: true, endedAt: '2026-06-01', appliesToFutureInvoicesOnly: true })
    expect(
      endDiscount({
        actorIsTeam: true,
        actorId: 't1',
        current: null,
        reason: 'x',
        today: '2026-06-01',
      }).ok,
    ).toBe(false)
  })
})

describe('a payment link (PLK-001 to PLK-003)', () => {
  const base = {
    invoiceNumber: 'INV-2026-000041',
    payState: 'unpaid' as const,
    amountMinor: 1900,
    currency: 'USD',
  }

  it('binds the link to the invoice’s exact amount and keeps cards off our surfaces', () => {
    const d = decidePaymentLink(base)
    expect(d).toMatchObject({
      ok: true,
      link: {
        invoiceNumber: 'INV-2026-000041',
        amountMinor: 1900,
        currency: 'USD',
        providerHosted: true,
      },
      shownOnInvoiceScreen: true,
      includedInInvoiceMail: true,
      cardFieldsOnOurSurface: false,
      createsCharge: false,
    })
  })

  it('never shows on a settled, void or zero invoice', () => {
    expect(decidePaymentLink({ ...base, payState: 'paid' }).ok).toBe(false)
    expect(decidePaymentLink({ ...base, payState: 'void' }).ok).toBe(false)
    expect(decidePaymentLink({ ...base, payState: 'credited-zero' }).ok).toBe(false)
    expect(decidePaymentLink({ ...base, amountMinor: 0 }).ok).toBe(false)
    expect(linkVisibility({ payState: 'paid', amountMinor: 1900 })).toEqual({
      onScreen: false,
      inMail: false,
    })
    expect(linkVisibility({ payState: 'unpaid', amountMinor: 1900 })).toEqual({
      onScreen: true,
      inMail: true,
    })
  })

  it('settles only on an exact, same-currency payment', () => {
    expect(
      applyLinkPayment({
        invoiceNumber: 'INV-2026-000041',
        invoiceAmountMinor: 1900,
        paidAmountMinor: 1900,
        currency: 'USD',
        invoiceCurrency: 'USD',
      }),
    ).toEqual({ ok: true, settlesInvoice: true, payState: 'paid' })
    expect(
      applyLinkPayment({
        invoiceNumber: 'INV-2026-000041',
        invoiceAmountMinor: 1900,
        paidAmountMinor: 1000,
        currency: 'USD',
        invoiceCurrency: 'USD',
      }).ok,
    ).toBe(false)
    expect(
      applyLinkPayment({
        invoiceNumber: 'INV-2026-000041',
        invoiceAmountMinor: 1900,
        paidAmountMinor: 1900,
        currency: 'EUR',
        invoiceCurrency: 'USD',
      }).ok,
    ).toBe(false)
  })
})

describe("members' terms acceptance (TOU-001 to TOU-003)", () => {
  const set = setTerms({
    actorIsOwner: true,
    actorId: 'u1',
    currentVersion: 0,
    text: ' House rules. ',
    setAt: '2026-06-01T09:00:00Z',
  })
  const terms: WorkspaceTerms | null = set.ok ? set.terms : null

  it('stamps a version the app assigns and never edits the owner’s words', () => {
    expect(set.ok && set.terms.version).toBe(1)
    expect(set.ok && set.terms.text).toBe('House rules.')
    expect(set.ok && set.appEditsText).toBe(false)
    expect(
      setTerms({ actorIsOwner: false, actorId: 'u2', currentVersion: 0, text: 'x', setAt: 't' }).ok,
    ).toBe(false)
    expect(
      setTerms({ actorIsOwner: true, actorId: 'u1', currentVersion: 0, text: ' ', setAt: 't' }).ok,
    ).toBe(false)
    expect(
      setTerms({
        actorIsOwner: true,
        actorId: 'u1',
        currentVersion: 0,
        text: 'x'.repeat(TERMS_MAX_CHARS + 1),
        setAt: 't',
      }).ok,
    ).toBe(false)
  })

  it('has no gate at all when the owner set no terms', () => {
    expect(joinStep({ terms: null })).toMatchObject({ gate: false, showsTextInFull: false })
    expect(joinStep({ terms })).toMatchObject({
      gate: true,
      showsTextInFull: true,
      explicitAccept: true,
      pretickedAnything: false,
      declineDeclinesInvitation: true,
    })
  })

  it('records who accepted which version, when and on which invitation', () => {
    const d = recordAcceptance({
      terms,
      memberId: 'm1',
      acceptedAt: '2026-06-02T08:00:00Z',
      timezone: 'Africa/Cairo',
      invitationId: 'inv_1',
      explicitlyAccepted: true,
    })
    expect(d).toMatchObject({
      ok: true,
      record: { memberId: 'm1', version: 1, timezone: 'Africa/Cairo', invitationId: 'inv_1' },
      event: 'member.terms_accepted',
    })
    expect(
      recordAcceptance({
        terms,
        memberId: 'm1',
        acceptedAt: 't',
        timezone: 'UTC',
        invitationId: 'inv_1',
        explicitlyAccepted: false,
      }).ok,
    ).toBe(false)
    expect(recordDecline({ memberId: 'm1', invitationId: 'inv_1' })).toMatchObject({
      invitationDeclined: true,
      recordKept: false,
    })
    expect(acceptanceRecordLimits().doesNotAnswer).toContain('a handwritten signature')
  })
})

describe('an optional cancellation reason (XSV-001 to XSV-003)', () => {
  it('cancels identically with no answer at all', () => {
    expect(decideCancellation({ answer: null })).toMatchObject({
      ok: true,
      cancelled: true,
      answer: null,
      storedOnProfile: false,
      stepsToCancel: 1,
    })
    expect(cancelConfirmShape()).toMatchObject({
      primaryAction: 'cancel-subscription',
      questionIsSecondary: true,
      questionRequired: false,
      extraStepsWhenAnswered: 0,
    })
  })

  it('keeps an honest answer and drops an unusable one without blocking the cancel', () => {
    const d = decideCancellation({ answer: { reason: 'price', text: '  too expensive  ' } })
    expect(d).toMatchObject({
      ok: true,
      cancelled: true,
      answer: { reason: 'price', text: 'too expensive' },
    })
    const junk = decideCancellation({
      answer: { reason: 'made-up', text: 'x'.repeat(CANCELLATION_TEXT_MAX + 50) },
    })
    expect(junk.ok && junk.cancelled).toBe(true)
    expect(junk.ok && junk.answer?.reason).toBeNull()
    expect(junk.ok && junk.answer?.text?.length).toBe(CANCELLATION_TEXT_MAX)
    expect(CANCELLATION_REASONS).toContain('project-ended')
  })

  it('attaches the answer to the event, never to the person', () => {
    expect(reasonReporting()).toMatchObject({
      attachesTo: 'cancellation-event',
      attachesToPersonProfile: false,
    })
  })
})
