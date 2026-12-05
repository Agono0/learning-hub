import { describe, expect, it } from 'vitest'
import {
  contactChangeOffer,
  decideResend,
  deliveryRow,
  downloadAvailability,
  type InvoiceSend,
} from '../src/billing/invoice-delivery'
import {
  archiveLinkNote,
  buildManifest,
  decideArchiveRequest,
  resolvePeriod,
  type ArchiveInvoice,
} from '../src/billing/invoice-archive'
import {
  DEFAULT_PAGE_SIZE,
  listInvoices,
  mayReadInvoiceList,
  sortInvoices,
  type ListableInvoice,
} from '../src/billing/invoice-list'
import {
  decideMailLanguageChange,
  mailLanguageNote,
  renderMail,
  resolveMailLanguage,
} from '../src/billing/mail-language'

describe('invoice delivery and resend (INR-001 to INR-003)', () => {
  const sent: InvoiceSend[] = [
    { state: 'sending', at: '2026-06-01T09:00:00Z', to: 'ap@firm.example' },
    { state: 'delivered', at: '2026-06-01T09:00:20Z', to: 'ap@firm.example' },
  ]

  it('shows the latest state, the address and the send count', () => {
    const row = deliveryRow({ invoiceNumber: 'INV-2026-000041', sends: sent })
    expect(row).toMatchObject({
      sendCount: 2,
      problem: null,
      resendAllowed: true,
      downloadAlwaysWorks: true,
    })
    expect(row.latest?.state).toBe('delivered')
    expect(row.latest?.to).toBe('ap@firm.example')
    expect(deliveryRow({ invoiceNumber: 'INV-2026-000042', sends: [] }).problem).toEqual({
      key: 'billing.records.delivery.not-sent',
    })
  })

  it('states a bounce in plain words and refuses a resend after a complaint', () => {
    const bounced = deliveryRow({
      invoiceNumber: 'INV-2026-000041',
      sends: [
        { state: 'bounced', at: 't', to: 'ap@firm.example', bounceKind: 'address-not-found' },
      ],
    })
    expect(bounced.problem).toEqual({ key: 'billing.records.delivery.bounced' })
    expect(bounced.bounceKind).toBe('address-not-found')
    expect(bounced.resendAllowed).toBe(true)
    const complained = deliveryRow({
      invoiceNumber: 'INV-2026-000041',
      sends: [{ state: 'complained', at: 't', to: 'ap@firm.example' }],
    })
    expect(complained.resendAllowed).toBe(false)
    expect(
      decideResend({
        invoiceNumber: 'INV-2026-000041',
        sends: [{ state: 'complained', at: 't', to: 'ap@firm.example' }],
        to: 'ap@firm.example',
        billingContact: 'ap@firm.example',
      }).ok,
    ).toBe(false)
  })

  it('starts a fresh state line on resend and only to the billing contact', () => {
    const d = decideResend({
      invoiceNumber: 'INV-2026-000041',
      sends: sent,
      to: 'ap@firm.example',
      billingContact: 'ap@firm.example',
    })
    expect(d).toMatchObject({ ok: true, startsNewStateLine: true, sendCount: 3, state: 'sending' })
    expect(
      decideResend({
        invoiceNumber: 'x',
        sends: sent,
        to: 'other@firm.example',
        billingContact: 'ap@firm.example',
      }).ok,
    ).toBe(false)
  })

  it('offers the unpaid invoice to a new contact and keeps download independent', () => {
    expect(
      contactChangeOffer({
        newAddress: 'new@firm.example',
        unpaidInvoiceNumber: 'INV-2026-000041',
      }),
    ).toMatchObject({
      offerResend: true,
      invoiceNumber: 'INV-2026-000041',
    })
    expect(
      contactChangeOffer({ newAddress: 'new@firm.example', unpaidInvoiceNumber: null }).offerResend,
    ).toBe(false)
    expect(downloadAvailability()).toEqual({
      alwaysAvailable: true,
      requiresMailState: false,
      requiresDelivery: false,
    })
  })
})

describe('the invoice archive (BIX-001 to BIX-003)', () => {
  const invoices: ArchiveInvoice[] = [
    { number: 'INV-2025-000010', issuedOn: '2025-03-01', kind: 'invoice', state: 'paid' },
    { number: 'INV-2025-000011', issuedOn: '2025-04-01', kind: 'invoice', state: 'void' },
    { number: 'CN-2025-000012', issuedOn: '2025-04-01', kind: 'credit_note', state: 'issued' },
    { number: 'INV-2026-000013', issuedOn: '2026-01-05', kind: 'invoice', state: 'open' },
  ]

  it('names the chosen period and refuses a non-billing role', () => {
    const d = decideArchiveRequest({
      role: 'billing-contact',
      preset: 'last-year',
      today: '2026-06-01',
    })
    expect(d).toMatchObject({
      ok: true,
      requestRecorded: true,
      builtAsJob: true,
      deletionLogged: true,
      period: { stated: 'the year 2025', closed: true },
    })
    expect(
      decideArchiveRequest({ role: 'admin', preset: 'last-year', today: '2026-06-01' }).ok,
    ).toBe(false)
    expect(resolvePeriod({ preset: 'all', today: '2026-06-01' }).stated).toBe(
      'all invoices to date',
    )
    expect(resolvePeriod({ preset: 'this-quarter', today: '2026-06-01' })).toMatchObject({
      from: '2026-04-01',
      to: '2026-06-30',
    })
  })

  it('includes voided and corrected invoices with their states, in a stable order', () => {
    const period = resolvePeriod({ preset: 'last-year', today: '2026-06-01' })
    const manifest = buildManifest({ period, invoices })
    expect(manifest.invoiceCount).toBe(3)
    expect(manifest.entries.map((e) => e.number)).toEqual([
      'INV-2025-000010',
      'CN-2025-000012',
      'INV-2025-000011',
    ])
    expect(manifest.entries.map((e) => e.state)).toContain('void')
    expect(manifest.period).toBe('the year 2025')
  })

  it('is byte-stable for a closed period and states the link expiry', () => {
    const period = resolvePeriod({ preset: 'last-year', today: '2026-06-01' })
    const first = buildManifest({ period, invoices })
    const second = buildManifest({ period, invoices: [...invoices].reverse() })
    expect(second.fingerprint).toBe(first.fingerprint)
    expect(archiveLinkNote({ expiresOn: '2026-06-08' })).toContain('works until 2026-06-08')
  })
})

describe('the invoice list (IVL-001 to IVL-003)', () => {
  const rows: ListableInvoice[] = [
    {
      number: 'INV-2026-000002',
      issuedOn: '2026-02-01',
      status: 'paid',
      buyerReference: 'PO-114',
      amountMinor: 1900,
    },
    {
      number: 'INV-2026-000003',
      issuedOn: '2026-03-01',
      status: 'open',
      buyerReference: null,
      amountMinor: 2400,
    },
    {
      number: 'INV-2026-000001',
      issuedOn: '2026-02-01',
      status: 'void',
      buyerReference: 'PO-900',
      amountMinor: 100,
    },
    {
      number: 'INV-2026-000004',
      issuedOn: '2026-04-01',
      status: 'past-due',
      buyerReference: 'CC-7',
      amountMinor: 2400,
    },
  ]

  it('orders newest-first, stable by number on the same day', () => {
    expect(sortInvoices(rows).map((r) => r.number)).toEqual([
      'INV-2026-000004',
      'INV-2026-000003',
      'INV-2026-000001',
      'INV-2026-000002',
    ])
  })

  it('filters by status and searches the number or the buyer reference', () => {
    expect(
      listInvoices(rows, { status: 'open', search: '', page: 1, pageSize: 25 }).totalCount,
    ).toBe(1)
    expect(
      listInvoices(rows, { status: null, search: 'po-114', page: 1, pageSize: 25 }).rows[0]?.number,
    ).toBe('INV-2026-000002')
    expect(
      listInvoices(rows, { status: null, search: '000004', page: 1, pageSize: 25 }).totalCount,
    ).toBe(1)
    expect(
      listInvoices(rows, { status: null, search: 'nothing', page: 1, pageSize: 25 }).totalCount,
    ).toBe(0)
  })

  it('paginates with the total count and clamps the page', () => {
    const page = listInvoices(rows, { status: null, search: '', page: 2, pageSize: 3 })
    expect(page).toMatchObject({ totalCount: 4, page: 2, pageSize: 3, pageCount: 2 })
    expect(page.rows).toHaveLength(1)
    expect(listInvoices(rows, { status: null, search: '', page: 9, pageSize: 3 }).page).toBe(2)
    expect(DEFAULT_PAGE_SIZE).toBe(25)
    expect(mayReadInvoiceList('billing-contact').allowed).toBe(true)
    expect(mayReadInvoiceList('member').allowed).toBe(false)
  })
})

describe('the language of billing mail (MLL-001 to MLL-003)', () => {
  it('follows the invoice language until the workspace overrides it', () => {
    expect(resolveMailLanguage({ override: null, invoiceLanguage: 'ar' })).toMatchObject({
      ok: true,
      language: 'ar',
      source: 'invoice-language-default',
      appliesToFutureMailOnly: true,
      figuresFollowBillingFormat: true,
    })
    expect(resolveMailLanguage({ override: 'en', invoiceLanguage: 'ar' })).toMatchObject({
      language: 'en',
      source: 'workspace-override',
    })
    expect(resolveMailLanguage({ override: 'fr', invoiceLanguage: 'ar' }).ok).toBe(false)
  })

  it('is the owner’s single setting, applying to future mail only', () => {
    expect(decideMailLanguageChange({ actorIsOwner: true, next: 'en' })).toMatchObject({
      ok: true,
      language: 'en',
      appliesToFutureMailOnly: true,
      audit: { action: 'workspace.billing_mail_language_changed', to: 'en' },
    })
    expect(decideMailLanguageChange({ actorIsOwner: true, next: null })).toMatchObject({
      ok: true,
      language: null,
    })
    expect(decideMailLanguageChange({ actorIsOwner: false, next: 'en' }).ok).toBe(false)
    expect(mailLanguageNote({ override: null, invoiceLanguage: 'ar' })).toEqual({
      key: 'billing.records.mail.follows',
      params: { language: 'ar' },
    })
    expect(mailLanguageNote({ override: 'en', invoiceLanguage: 'ar' })).toEqual({
      key: 'billing.records.mail.override',
      params: { mail: 'en', invoice: 'ar' },
    })
  })

  it('renders the words in the mail language and leaves the figures as formatted', () => {
    const mail = renderMail({
      language: 'ar',
      kind: 'invoice',
      subject: { en: 'Your invoice', ar: 'فاتورتك' },
      formattedFigures: ['1,900.00 USD', '2026-06-01'],
    })
    expect(mail.subject).toBe('فاتورتك')
    expect(mail.figures).toEqual(['1,900.00 USD', '2026-06-01'])
  })
})
