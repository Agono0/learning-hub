import { describe, expect, it } from 'vitest'
import {
  BUYER_REFERENCE_MAX,
  BUYER_REFERENCE_POSITION,
  decideReferenceChange,
  normalizeReference,
  referenceOnDocument,
} from '../src/billing/buyer-reference'
import {
  INVOICE_LANGUAGES,
  decideLanguageChange,
  invoiceCopy,
  isInvoiceLanguage,
  resolveInvoiceLanguage,
} from '../src/billing/invoice-language'
import {
  MAX_EXTRA_RECIPIENTS,
  decideAddRecipient,
  decideConfirmRecipient,
  decideRemoveRecipient,
  recipientsForInvoice,
  type ExtraRecipient,
} from '../src/billing/recipients'
import {
  BILLING_REPLY_MAILBOX,
  isNoReplyAddress,
  replyHeaderFor,
  replyQueueRunbook,
} from '../src/billing/reply-address'

describe("a buyer's reference (PON-001 to PON-003)", () => {
  it('takes a short free-text reference and tidies only its spacing', () => {
    expect(normalizeReference({ raw: '  PO-2026/114  ' })).toEqual({
      ok: true,
      value: 'PO-2026/114',
      printsAt: BUYER_REFERENCE_POSITION,
    })
    const spaced = normalizeReference({ raw: 'PO   2026' })
    expect(spaced.ok && spaced.value).toBe('PO 2026')
    const cleared = normalizeReference({ raw: '' })
    expect(cleared.ok && cleared.value).toBe('')
    expect(normalizeReference({ raw: 'x'.repeat(BUYER_REFERENCE_MAX + 1) }).ok).toBe(false)
    expect(normalizeReference({ raw: 'PO\u0007<114>' }).ok).toBe(false)
  })

  it('is set by the billing contact or an owner, audited, and only for future invoices', () => {
    const d = decideReferenceChange({
      actorRole: 'billing-contact',
      actorId: 'u1',
      current: null,
      raw: 'PO-2026/114',
    })
    expect(d).toMatchObject({
      ok: true,
      value: 'PO-2026/114',
      audit: {
        action: 'billing.buyer_reference.changed',
        from: null,
        to: 'PO-2026/114',
        actorId: 'u1',
      },
      appliesToFutureInvoicesOnly: true,
      previewShown: true,
    })
    expect(
      decideReferenceChange({ actorRole: 'member', actorId: 'u2', current: null, raw: 'PO-1' }).ok,
    ).toBe(false)
    expect(
      decideReferenceChange({ actorRole: 'owner', actorId: 'u1', current: 'PO-1', raw: 'PO-1' }).ok,
    ).toBe(false)
  })

  it('prints the same value on the mail and the download', () => {
    const mail = referenceOnDocument({ stored: 'PO-2026/114', copy: 'mail' })
    const download = referenceOnDocument({ stored: 'PO-2026/114', copy: 'download' })
    expect(mail).toEqual(download)
    expect(mail.present).toBe(true)
    expect(referenceOnDocument({ stored: null, copy: 'mail' }).present).toBe(false)
  })
})

describe("the invoice's language (INL-001 to INL-003)", () => {
  it('defaults from the display language and only accepts languages the app ships', () => {
    expect(resolveInvoiceLanguage({ chosen: null, displayLanguage: 'ar-EG' })).toMatchObject({
      ok: true,
      language: 'ar',
      source: 'display-language-default',
    })
    expect(resolveInvoiceLanguage({ chosen: null, displayLanguage: 'fr' })).toMatchObject({
      language: 'en',
    })
    expect(resolveInvoiceLanguage({ chosen: 'ar', displayLanguage: 'en' })).toMatchObject({
      language: 'ar',
      source: 'chosen',
    })
    expect(resolveInvoiceLanguage({ chosen: 'fr', displayLanguage: 'en' }).ok).toBe(false)
    expect(INVOICE_LANGUAGES).toEqual(['en', 'ar'])
    expect(isInvoiceLanguage('ar')).toBe(true)
  })

  it('is the owner’s pick, and already-issued invoices keep theirs', () => {
    const d = decideLanguageChange({ actorIsOwner: true, actorId: 'u1', next: 'ar' })
    expect(d).toMatchObject({
      ok: true,
      language: 'ar',
      audit: { action: 'workspace.invoice_language.changed', to: 'ar' },
      appliesToFutureInvoicesOnly: true,
    })
    expect(decideLanguageChange({ actorIsOwner: false, actorId: 'u2', next: 'ar' }).ok).toBe(false)
    expect(decideLanguageChange({ actorIsOwner: true, actorId: 'u1', next: 'fr' }).ok).toBe(false)
  })

  it('changes the words, never the customer’s own text', () => {
    const words = { workspaceName: 'مدرسة النيل', lineDescriptions: ['Pro plan, 10 seats'] }
    const en = invoiceCopy({ language: 'en', customerWords: words })
    const ar = invoiceCopy({ language: 'ar', customerWords: words })
    expect(en.labels.total).toBe('Total')
    expect(ar.labels.total).toBe('الإجمالي')
    expect(en.footer).toMatch(/English/)
    expect(ar.footer).toMatch(/العربية/)
    expect(ar.workspaceName).toBe(en.workspaceName)
    expect(ar.lineDescriptions).toEqual(en.lineDescriptions)
  })
})

describe('extra invoice recipients (CPY-001 to CPY-003)', () => {
  const existing: ExtraRecipient[] = [{ address: 'ap@firm.example', confirmed: true }]

  it('is owner-only, re-authenticated, bounded, and unconfirmed until answered', () => {
    const d = decideAddRecipient({
      actorIsOwner: true,
      reauthenticated: true,
      existing: [],
      rawAddress: ' Books@Firm.Example ',
    })
    expect(d).toMatchObject({
      ok: true,
      address: 'books@firm.example',
      receivesInvoicesUntilConfirmed: false,
      confirmationMailSent: true,
    })
    expect(
      decideAddRecipient({
        actorIsOwner: false,
        reauthenticated: true,
        existing: [],
        rawAddress: 'a@b.co',
      }).ok,
    ).toBe(false)
    expect(
      decideAddRecipient({
        actorIsOwner: true,
        reauthenticated: false,
        existing: [],
        rawAddress: 'a@b.co',
      }).ok,
    ).toBe(false)
    expect(
      decideAddRecipient({
        actorIsOwner: true,
        reauthenticated: true,
        existing: [],
        rawAddress: 'nope',
      }).ok,
    ).toBe(false)
    expect(
      decideAddRecipient({
        actorIsOwner: true,
        reauthenticated: true,
        existing,
        rawAddress: 'AP@firm.example',
      }).ok,
    ).toBe(false)
    const full: ExtraRecipient[] = Array.from({ length: MAX_EXTRA_RECIPIENTS }, (_, i) => ({
      address: `a${i}@firm.example`,
      confirmed: true,
    }))
    expect(
      decideAddRecipient({
        actorIsOwner: true,
        reauthenticated: true,
        existing: full,
        rawAddress: 'new@firm.example',
      }).ok,
    ).toBe(false)
  })

  it('confirms with a matching link and removes on request', () => {
    const pending: ExtraRecipient[] = [{ address: 'books@firm.example', confirmed: false }]
    expect(
      decideConfirmRecipient({
        existing: pending,
        address: 'books@firm.example',
        tokenMatches: false,
      }).ok,
    ).toBe(false)
    const confirmed = decideConfirmRecipient({
      existing: pending,
      address: 'books@firm.example',
      tokenMatches: true,
    })
    expect(confirmed.ok && confirmed.recipients).toEqual([
      { address: 'books@firm.example', confirmed: true },
    ])
    expect(
      decideRemoveRecipient({ actorIsOwner: true, existing, address: 'ap@firm.example' }),
    ).toEqual({
      ok: true,
      recipients: [],
    })
    expect(
      decideRemoveRecipient({ actorIsOwner: false, existing, address: 'ap@firm.example' }).ok,
    ).toBe(false)
  })

  it('sends to the billing contact always, and only to confirmed extras', () => {
    const r = recipientsForInvoice({
      billingContact: 'Owner@Example.com',
      extras: [
        { address: 'ap@firm.example', confirmed: true },
        { address: 'new@firm.example', confirmed: false },
      ],
    })
    expect(r.to).toBe('owner@example.com')
    expect(r.cc).toEqual(['ap@firm.example'])
    expect(r.unconfirmedSkipped).toEqual(['new@firm.example'])
  })
})

describe('where replies go (RPL-001 to RPL-003)', () => {
  it('never comes from a no-reply address', () => {
    expect(isNoReplyAddress('no-reply@learning-hub.example')).toBe(true)
    expect(replyHeaderFor({ kind: 'invoice', replyTo: 'no-reply@learning-hub.example' }).ok).toBe(
      false,
    )
    expect(replyHeaderFor({ kind: 'invoice', replyTo: 'someone@learning-hub.example' }).ok).toBe(
      false,
    )
    expect(replyHeaderFor({ kind: 'invoice', replyTo: '' }).ok).toBe(false)
  })

  it('names the one mailbox and what to expect from it', () => {
    const d = replyHeaderFor({ kind: 'payment-failed', replyTo: BILLING_REPLY_MAILBOX })
    expect(d.ok).toBe(true)
    if (!d.ok) return
    expect(d.replyTo).toBe(BILLING_REPLY_MAILBOX)
    expect(d.footerLine).toContain('A person reads this')
    expect(d.footerLine).toContain(BILLING_REPLY_MAILBOX)
    expect(d.stablePerDomain).toBe(true)
  })

  it('states the queue’s owner and cadence in the runbook', () => {
    expect(replyQueueRunbook()).toMatchObject({
      mailbox: BILLING_REPLY_MAILBOX,
      owner: 'billing operations',
      unreadQueueWorseThanNoReply: true,
    })
    expect(replyQueueRunbook().cadence).toMatch(/business day/)
  })
})
