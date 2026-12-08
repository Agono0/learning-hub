/**
 * The billing records screen's rules (spec 15): issuing a record, voiding it, correcting it, and the
 * statements the screen makes about exports, retention, mail, the payment method and the currency.
 *
 * These are the tests for the wiring as much as for the arithmetic: each case reaches the rule module
 * that owns the answer (`invoice-numbering`, `one-off-charge`, `buyer-reference`, `sales-tax`,
 * `credit-application`, `void-invoice`, `correction`, `ledger-export`, `year-summary`,
 * `invoice-archive`, `record-retention`, `billing-retention`, `invoice-delivery`, `payment-method`,
 * `replies`, `reply-address`, `mail-language`, `invoice-language`, `contacts`, `currency-change`,
 * `plan-change-request`, `tax-exemption`) through the screen's own entry point, so a module that
 * stops being imported fails here.
 */
import { describe, expect, it } from 'vitest'
import {
  archiveView,
  correctionView,
  currencyView,
  decideIssue,
  deliveryView,
  gapView,
  identityView,
  ledgerView,
  mailView,
  methodView,
  nextNumber,
  planAskView,
  recordPayState,
  recordsScreen,
  referenceView,
  retentionView,
  taxIdentityView,
  voidView,
  yearView,
  type RecordsInput,
  type StoredRecord,
} from '../src/billing/records'
import { REQUIRED_SELLER_FIELDS } from '../src/billing/seller-identity'

const invoice = (over: Partial<StoredRecord> = {}): StoredRecord => ({
  id: 'inv_1',
  number: 'INV-2026-000001',
  kind: 'invoice',
  currency: 'USD',
  netMinor: 10_000,
  taxMinor: 1_400,
  totalMinor: 11_400,
  creditAppliedMinor: 0,
  status: 'open',
  issuedAt: '2026-03-01T09:00:00.000Z',
  dueAt: '2026-03-31T09:00:00.000Z',
  paidAt: null,
  buyerReference: null,
  disputeOpen: false,
  ...over,
})

const base = (over: Partial<RecordsInput> = {}): RecordsInput => ({
  workspaceId: 'ws_1',
  role: 'owner',
  currency: 'USD',
  timeZone: 'UTC',
  today: '2026-12-04',
  now: '2026-12-04T10:00:00.000Z',
  records: [invoice()],
  // A complete seller block: the invoice prints the seller's own identity, and an incomplete one
  // refuses the document (SEL-001). Every case below starts from a workspace that has one.
  seller: {
    legalName: 'Agono Ltd',
    address: '12 Nile Street, Cairo',
    registration: 'CR-4411',
    contact: 'billing@agono.example',
  },
  buyerReference: null,
  invoiceLanguage: null,
  mailLanguage: null,
  jurisdiction: '',
  plan: 'paid',
  displayLanguage: 'en',
  contacts: {
    primary: {
      memberId: 'mem_1',
      email: 'owner@example.test',
      isMember: true,
      addressVerified: true,
    },
    second: null,
  },
  extras: [],
  sends: [],
  method: null,
  creditBalanceMinor: 0,
  ...over,
})

const issueRequest = (over: Partial<Parameters<typeof decideIssue>[1]> = {}) => ({
  lines: [{ description: 'Annual plan', amountMinor: 12_000 }],
  providerTax: { ratePercent: 14, baseMinor: 12_000, amountMinor: 1_680 },
  exemption: 'none' as const,
  creditAppliedMinor: 0,
  buyerReference: 'PO-4411',
  language: null,
  prefix: 'INV',
  periodStart: '2026-12-01',
  periodEnd: '2026-12-31',
  dueOn: '2026-12-31',
  ...over,
})

describe('the next invoice number', () => {
  it('continues the workspace sequence and rolls over the year without resetting', () => {
    const records = [invoice({ number: 'INV-2026-000041' })]
    const next = nextNumber(records, 'INV', '2027-01-02T00:00:00.000Z', 'UTC')
    expect(next).toEqual({ number: 'INV-2027-000042', sequence: 42, year: 2027 })
  })

  it('refuses a prefix that is not two to six Latin capitals', () => {
    const next = nextNumber([], 'inv', '2026-12-04T00:00:00.000Z', 'UTC')
    expect('error' in next && next.error).toContain('prefix')
  })

  it('reports a sequence that is missing from the ledger', () => {
    const records = [
      invoice({ number: 'INV-2026-000001' }),
      invoice({ id: 'b', number: 'INV-2026-000003' }),
    ]
    expect(gapView(records, [])).toEqual(['sequence 2 is missing from the ledger'])
  })
})

describe('issuing a record', () => {
  it('takes the provider tax as given, adds it to the net, and consumes the next number', () => {
    const decision = decideIssue(base(), issueRequest())
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.plan.number).toBe('INV-2026-000002')
    expect(decision.plan.netMinor).toBe(12_000)
    expect(decision.plan.taxMinor).toBe(1_680)
    expect(decision.plan.totalMinor).toBe(13_680)
    expect(decision.plan.taxBasisNote).toContain('billing address')
    expect(decision.plan.buyerReference).toBe('PO-4411')
  })

  it('applies a credit balance and keeps the invoice when credit covers it whole', () => {
    const decision = decideIssue(
      base({ creditBalanceMinor: 13_680 }),
      issueRequest({ creditAppliedMinor: 13_680 }),
    )
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.plan.netDueMinor).toBe(0)
    expect(decision.plan.totalMinor).toBe(13_680)
  })

  it('keeps charging the provider tax while an exemption is only pending', () => {
    const decision = decideIssue(base(), issueRequest({ exemption: 'pending' }))
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.plan.taxMinor).toBe(1_680)
    // Nothing on the document claims an exemption that has not been verified.
    expect(decision.plan.exemptionNote).toBe('')
  })

  it('refuses the whole request when a line has no description or no positive amount', () => {
    const blank = decideIssue(
      base(),
      issueRequest({ lines: [{ description: '   ', amountMinor: 100 }] }),
    )
    expect(blank.ok).toBe(false)
    if (blank.ok) return
    expect(blank.refusals).toContainEqual({ key: 'billing.records.refusal.line-description' })

    const zero = decideIssue(
      base(),
      issueRequest({ lines: [{ description: 'x', amountMinor: 0 }] }),
    )
    expect(zero.ok).toBe(false)
  })

  it('refuses a buyer reference longer than the stated bound', () => {
    const decision = decideIssue(base(), issueRequest({ buyerReference: 'R'.repeat(61) }))
    expect(decision.ok).toBe(false)
    if (decision.ok) return
    expect(decision.refusals).toContainEqual({
      key: 'billing.records.refusal.reference-too-long',
      params: { max: 60 },
    })
  })

  it('writes the document in the chosen language and falls back to the display language', () => {
    const arabic = decideIssue(base(), issueRequest({ language: 'ar' }))
    expect(arabic.ok && arabic.plan.language).toBe('ar')
    const fallback = decideIssue(base({ displayLanguage: 'ar' }), issueRequest({ language: null }))
    expect(fallback.ok && fallback.plan.language).toBe('ar')
    const refused = decideIssue(base(), issueRequest({ language: 'fr' }))
    expect(refused.ok).toBe(false)
  })
})

describe('the record states', () => {
  it('reads paid, hand-settled, unpaid and void apart', () => {
    expect(recordPayState(invoice())).toBe('unpaid')
    expect(recordPayState(invoice({ paidAt: '2026-03-05T00:00:00.000Z' }))).toBe('paid')
    expect(recordPayState(invoice({ status: 'hand-settled' }))).toBe('hand-settled')
    expect(recordPayState(invoice({ status: 'void' }))).toBe('void')
  })

  it('gives an invoice covered by credit its own answer (#8083)', () => {
    // Credit covering the gross is neither paid nor unpaid: no money arrived, and nothing is due.
    expect(recordPayState(invoice({ creditAppliedMinor: 11_400 }))).toBe('credited-zero')
    // Partial credit leaves something to pay, so the invoice is still unpaid.
    expect(recordPayState(invoice({ creditAppliedMinor: 11_399 }))).toBe('unpaid')
    // A payment beats the credit: the provider's fact is the stronger one.
    expect(
      recordPayState(invoice({ creditAppliedMinor: 11_400, paidAt: '2026-03-05T00:00:00.000Z' })),
    ).toBe('paid')
    // A zero-value invoice is not "covered by credit" - nothing was applied to it.
    expect(recordPayState(invoice({ totalMinor: 0 }))).toBe('unpaid')
  })

  it('answers a credit note the way the settlements view does, not the way this list used to (#8083)', () => {
    // The two derivations disagreed here: a credit note read `void` in the settlements view and
    // `unpaid` on this list, for the same row. `unpaid` invites a payment nobody owes.
    expect(recordPayState(invoice({ kind: 'credit_note' }))).toBe('void')
    expect(recordPayState(invoice({ kind: 'void' }))).toBe('void')
  })

  it('voids an unpaid record and refuses a settled one with the reason', () => {
    const allowed = voidView(base(), invoice(), {
      reauthenticated: true,
      reason: 'issued to the wrong workspace',
      attemptInFlight: false,
    })
    expect(allowed.allowed).toBe(true)
    expect(allowed.mark).toBe('VOID')
    expect(allowed.lines[0]).toContain('is void')

    const refused = voidView(base(), invoice({ paidAt: '2026-03-05T00:00:00.000Z' }), {
      reauthenticated: true,
      reason: 'duplicate',
      attemptInFlight: false,
    })
    expect(refused.allowed).toBe(false)
    expect(refused.reason).toEqual({ key: 'billing.records.refusal.void-paid' })
  })

  it('records a correction as its own document that names the invoice', () => {
    const corrected = correctionView(base(), invoice(), {
      reason: 'wrong-seat-count',
      correctedAmountMinor: 9_000,
      correctedPosition: 'Three seats were billed instead of two.',
    })
    expect(corrected.ok).toBe(true)
    if (!corrected.ok) return
    expect(corrected.number).toBe('CRN-2026-000002')
    expect(corrected.document.ok).toBe(true)
    if (!corrected.document.ok) return
    expect(corrected.document.document.correctsInvoiceNumber).toBe('INV-2026-000001')
    expect(corrected.document.document.netEffect).toBe('credit')
  })

  it('refuses a correction with no stated reason', () => {
    const refused = correctionView(base(), invoice(), {
      reason: 'because',
      correctedAmountMinor: 9_000,
      correctedPosition: 'x',
    })
    expect(refused.ok).toBe(false)
  })
})

describe('what the screen states', () => {
  it('exports the ledger as CSV for the owner and refuses a member', () => {
    const owner = ledgerView(base(), { from: '2026-01-01', to: '2026-12-31' })
    expect(owner.allowed).toBe(true)
    expect(owner.csv).toContain('INV-2026-000001')
    const member = ledgerView(base({ role: 'member' }), { from: '2026-01-01', to: '2026-12-31' })
    expect(member.allowed).toBe(false)
    expect(member.reason).toEqual({ key: 'billing.records.refusal.ledger-role' })
  })

  it('summarizes the year from the stored rows', () => {
    const view = yearView(base(), 2026)
    expect(view.allowed).toBe(true)
    expect(view.summary?.lines).toHaveLength(1)
    expect(view.summary?.empty).toBe(false)
  })

  it('builds the archive manifest for the chosen period', () => {
    const view = archiveView(base(), 'this-year')
    expect(view.allowed).toBe(true)
    expect(view.period).toContain('2026')
    expect(view.manifest?.invoiceCount).toBe(1)
    const refused = archiveView(base({ role: 'member' }), 'this-year')
    expect(refused.allowed).toBe(false)
  })

  it('keeps every record and says no product action deletes one', () => {
    const view = retentionView(base())
    expect(view.billingRecordsExcluded).toBe(true)
    expect(view.line).toEqual({ key: 'billing.records.retention.no-jurisdiction' })
    expect(view.kept).toEqual([])
  })

  it('says an invoice has not been sent yet, and that the download always works', () => {
    const view = deliveryView(base())
    expect(view.rows[0]?.state).toBe('not-sent')
    expect(view.downloadAlwaysWorks).toBe(true)
  })

  it('states that no payment method is on file rather than hiding the row', () => {
    const view = methodView(base())
    expect(view.present).toBe(false)
    expect(view.line).toEqual({ key: 'billing.records.method.none' })
    expect(view.neverShows).toContain('cvc')
  })

  it('gives billing mail a reply address and a footer, never a no-reply one', () => {
    const view = mailView(base())
    expect(view.replyTo).toContain('billing@')
    expect(view.footer?.expectationLine.length).toBeGreaterThan(0)
    expect(view.languageNote).toEqual({
      key: 'billing.records.mail.follows',
      params: { language: 'en' },
    })
    expect(view.answererNever).toContain('card numbers')
  })

  it('refuses a currency change with no price book entry, in the rule own words', () => {
    const view = currencyView(base(), { nextCurrency: 'EUR', lastChangeOn: null })
    expect(view.allowed).toBe(false)
    expect(view.reason).toEqual({ key: 'billing.records.refusal.currency-no-price' })
    expect(view.note).toEqual({
      key: 'billing.records.currency.window',
      params: { months: 12 },
    })
  })

  it('refuses a plan ask from the owner, who changes the plan directly', () => {
    const view = planAskView(base(), {
      limitId: 'workspace_seats',
      reason: 'more seats',
      targetPlan: 'pro',
    })
    expect(view.allowed).toBe(false)
    expect(view.reason).toEqual({ key: 'billing.records.refusal.plan-owner-already' })
    expect(view.copy.toMember).toEqual({ key: 'billing.records.planask.member' })
  })

  it('prints the buyer reference in one stated position and offers both languages', () => {
    const view = referenceView(base({ buyerReference: 'PO-4411' }))
    expect(view.present).toBe(true)
    expect(view.position).toContain('below the invoice number')
    expect(view.languages).toEqual(['en', 'ar'])
  })

  it('names the buyer and every address the invoice mail may write to', () => {
    const view = identityView(base())
    expect(view.buyer).toEqual({
      key: 'billing.records.buyer.one',
      params: { primary: 'owner@example.test' },
    })
    expect(view.billedContacts).toContain('owner@example.test')
    expect(view.recipients.to).toBe('owner@example.test')
  })

  it('does not claim a tax identifier format it was not given', () => {
    const view = taxIdentityView(base())
    expect(view.ok).toBe(true)
    expect(view.visibleToCaller).toBe(true)
  })

  it('reads every section in one call', () => {
    const screen = recordsScreen(base(), 2026)
    expect(screen.padWidth).toBe(6)
    expect(screen.archivePresets.length).toBeGreaterThan(0)
    expect(screen.year.allowed).toBe(true)
  })
})

describe('the seller block', () => {
  it('refuses to number a document while the seller identity is incomplete', () => {
    const decision = decideIssue(base({ seller: {} }), issueRequest())
    expect(decision.ok).toBe(false)
    if (decision.ok) return
    expect(decision.refusals[0]).toEqual({
      key: 'billing.records.refusal.seller',
      params: {
        fields: [
          { key: 'billing.records.seller.field.legalName' },
          { key: 'billing.records.seller.field.address' },
          { key: 'billing.records.seller.field.registration' },
          { key: 'billing.records.seller.field.contact' },
        ],
      },
    })
  })

  it('numbers the document once every required seller field is configured', () => {
    const decision = decideIssue(base(), issueRequest())
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.plan.number).toBe('INV-2026-000002')
  })

  it('says which fields are missing instead of printing a blank seller', () => {
    const view = identityView(base({ seller: { legalName: 'Agono Ltd' } }))
    expect(view.seller.ok).toBe(false)
    expect(view.seller.missing).toEqual(
      REQUIRED_SELLER_FIELDS.filter((field) => field !== 'legalName'),
    )
    const complete = identityView(base())
    expect(complete.seller.ok).toBe(true)
    expect(complete.seller.line).toBe('Agono Ltd')
  })
})
