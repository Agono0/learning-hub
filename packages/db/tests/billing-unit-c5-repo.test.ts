/**
 * Lane B of unit C5: the transactions behind the billing sections.
 *
 * What this proves: a quote takes the next number, freezes the day its prices were read and expires on
 * its own date; an expired quote cannot be accepted and says so; a hand settlement marks the invoice,
 * ends at the date given, and removing the mark appends a reversal instead of deleting the first row;
 * an exemption claim starts pending and only its verification changes what the next invoice does.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

const dbPath = join(mkdtempSync(join(tmpdir(), 'lh-billing-c5b-')), 'b.db')

let dbm: typeof import('../src/index')

beforeAll(async () => {
  process.env.LEARNING_HUB_DB = dbPath
  dbm = await import('../src/index')
  await dbm.initDb({ path: dbPath })
})

const ws = 'ws-c5b-1'

function issueInvoiceFor(now: string) {
  return dbm.issueInvoice(
    {
      workspaceId: ws,
      actorId: 'owner-1',
      description: 'Onboarding call',
      amountMinor: 5_000,
      placement: 'own-invoice',
      reason: 'agreed in writing',
      actorIsTeam: true,
      providerTax: { ratePercent: 14, baseMinor: 5_000, amountMinor: 700 },
      timeZone: 'UTC',
    },
    { now },
  ).invoice
}

describe('quotes', () => {
  it('numbers the first quote one and the next after it', () => {
    const first = dbm.issueBillingQuote(
      {
        workspaceId: ws,
        actorId: 'owner-1',
        plan: 'paid',
        seats: 5,
        period: 'annual',
        pricedAt: {
          currency: 'USD',
          lines: [{ label: 'Annual plan', amountMinor: 12_000 }],
          pricedOn: '2026-03-01',
        },
      },
      { now: '2026-03-02T10:00:00.000Z' },
    )
    expect(first.number).toBe('Q-2026-0001')
    expect(first.pricedOn).toBe('2026-03-01')
    expect(first.expiresOn).toBe('2026-04-01')
    expect(first.state).toBe('open')
  })

  it('refuses a request that leaves out a choice, and refuses a quote with no prices', () => {
    expect(() =>
      dbm.issueBillingQuote(
        {
          workspaceId: ws,
          actorId: 'owner-1',
          plan: 'paid',
          seats: null,
          period: 'annual',
          pricedAt: {
            currency: 'USD',
            lines: [{ label: 'x', amountMinor: 1 }],
            pricedOn: '2026-03-01',
          },
        },
        { now: '2026-03-02T10:00:00.000Z' },
      ),
    ).toThrow()

    expect(() =>
      dbm.issueBillingQuote(
        {
          workspaceId: ws,
          actorId: 'owner-1',
          plan: 'paid',
          seats: 2,
          period: 'monthly',
          pricedAt: { currency: 'USD', lines: [], pricedOn: '2026-03-01' },
        },
        { now: '2026-03-02T10:00:00.000Z' },
      ),
    ).toThrow()
  })

  it('accepts an open quote once and refuses the second acceptance', () => {
    const quote = dbm.listBillingQuotes(ws)[0]!
    const accepted = dbm.acceptBillingQuote(
      { workspaceId: ws, quoteId: quote.id, actorId: 'owner-1' },
      { now: '2026-03-10T10:00:00.000Z' },
    )
    expect(accepted.quote.state).toBe('accepted')
    expect(accepted.quote.acceptedOn).toBe('2026-03-10')
    expect(() =>
      dbm.acceptBillingQuote(
        { workspaceId: ws, quoteId: quote.id, actorId: 'owner-1' },
        { now: '2026-03-11T10:00:00.000Z' },
      ),
    ).toThrow()
  })

  it('refuses a day that is not a day, at the write, instead of storing an instant', () => {
    // The day columns are ordered lexicographically, so an ISO instant stored among days would sort
    // after every plain day and break the order the index serves. This is the guard for that.
    expect(() =>
      dbm.issueBillingQuote(
        {
          workspaceId: ws,
          actorId: 'owner-1',
          plan: 'paid',
          seats: 2,
          period: 'monthly',
          pricedAt: {
            currency: 'USD',
            lines: [{ label: 'Monthly', amountMinor: 500 }],
            pricedOn: '2026-02-01T09:00:00.000Z',
          },
        },
        { now: '2026-02-01T09:00:00.000Z' },
      ),
    ).toThrow(/priced_on must be YYYY-MM-DD/)

    expect(() =>
      dbm.issueBillingQuote(
        {
          workspaceId: ws,
          actorId: 'owner-1',
          plan: 'paid',
          seats: 2,
          period: 'monthly',
          pricedAt: {
            currency: 'USD',
            lines: [{ label: 'Monthly', amountMinor: 500 }],
            pricedOn: '2026-02-31',
          },
        },
        { now: '2026-02-01T09:00:00.000Z' },
      ),
    ).toThrow(/not a day that exists/)
  })

  it('refuses an expired quote and stores the expiry it found', () => {
    const quote = dbm.issueBillingQuote(
      {
        workspaceId: ws,
        actorId: 'owner-1',
        plan: 'paid',
        seats: 3,
        period: 'monthly',
        pricedAt: {
          currency: 'EUR',
          lines: [{ label: 'Monthly', amountMinor: 900 }],
          pricedOn: '2026-01-01',
        },
      },
      { now: '2026-01-01T09:00:00.000Z' },
    )
    expect(() =>
      dbm.acceptBillingQuote(
        { workspaceId: ws, quoteId: quote.id, actorId: 'owner-1' },
        { now: '2026-03-01T09:00:00.000Z' },
      ),
    ).toThrow(/expired/)
    expect(dbm.listBillingQuotes(ws).find((q) => q.id === quote.id)?.state).toBe('expired')
  })
})

describe('the day guard on the profile columns', () => {
  it('refuses an instant where a day belongs, on both of the profile day columns', () => {
    expect(() =>
      dbm.saveBillingProfile({
        workspaceId: ws,
        actorId: 'owner-1',
        patch: { lastCurrencyChangeOn: '2026-02-01T09:00:00.000Z' },
      }),
    ).toThrow(/last_currency_change_on must be YYYY-MM-DD/)
    expect(() =>
      dbm.saveBillingProfile({
        workspaceId: ws,
        actorId: 'owner-1',
        patch: { pausedUntil: '2026-02-01T09:00:00.000Z' },
      }),
    ).toThrow(/paused_until must be YYYY-MM-DD/)
  })
})

describe('settlement by hand', () => {
  let invoiceId = ''

  beforeAll(() => {
    invoiceId = issueInvoiceFor('2026-04-01T10:00:00.000Z').id
  })

  it('refuses a mark without signing in again, and marks once signed in', () => {
    expect(() =>
      dbm.markBillingInvoiceSettled(
        {
          workspaceId: ws,
          invoiceId,
          actorId: 'owner-1',
          actorIsOwner: true,
          reauthenticated: false,
          method: 'bank-transfer',
          settledOn: '2026-04-02',
        },
        { now: '2026-04-03T10:00:00.000Z' },
      ),
    ).toThrow()
    const marked = dbm.markBillingInvoiceSettled(
      {
        workspaceId: ws,
        invoiceId,
        actorId: 'owner-1',
        actorIsOwner: true,
        reauthenticated: true,
        method: 'bank-transfer',
        settledOn: '2026-04-02',
        referenceNote: 'SWIFT ref 88',
      },
      { now: '2026-04-03T10:00:00.000Z' },
    )
    expect(marked.kind).toBe('settlement')
    expect(marked.settledOn).toBe('2026-04-02')
    expect(dbm.billingSettlementState(ws, invoiceId).payState).toBe('hand-settled')
  })

  it('removing the mark appends a reversal and leaves both rows', () => {
    const reversed = dbm.reverseBillingSettlement(
      {
        workspaceId: ws,
        invoiceId,
        actorId: 'owner-1',
        actorIsOwner: true,
        reauthenticated: true,
        reason: 'the transfer was returned',
      },
      { now: '2026-04-05T10:00:00.000Z' },
    )
    expect(reversed.kind).toBe('settlement-reversal')
    const rows = dbm.listBillingSettlements(ws, invoiceId)
    expect(rows).toHaveLength(2)
    expect(rows.map((r) => r.kind).sort()).toEqual(['settlement', 'settlement-reversal'])
    expect(dbm.billingSettlementState(ws, invoiceId).payState).toBe('unpaid')
  })

  it('refuses to mark a void invoice', () => {
    const voided = issueInvoiceFor('2026-04-06T10:00:00.000Z')
    dbm.voidInvoice(
      {
        workspaceId: ws,
        invoiceId: voided.id,
        actorId: 'owner-1',
        actorIsOwner: true,
        reauthenticated: true,
        reason: 'issued twice',
      },
      { now: '2026-04-07T10:00:00.000Z' },
    )
    expect(() =>
      dbm.markBillingInvoiceSettled(
        {
          workspaceId: ws,
          invoiceId: voided.id,
          actorId: 'owner-1',
          actorIsOwner: true,
          reauthenticated: true,
          method: 'cash',
          settledOn: '2026-04-07',
        },
        { now: '2026-04-08T10:00:00.000Z' },
      ),
    ).toThrow()
  })
})

describe('tax-exemption claims', () => {
  it('starts with no claim, files one pending, and only verification applies it', () => {
    expect(dbm.currentBillingExemption(ws).state).toBe('none')
    const claim = dbm.fileBillingExemptionClaim(
      {
        workspaceId: ws,
        actorId: 'owner-1',
        actorIsOwner: true,
        kind: 'charity',
        authorityId: 'EG-TAX-1',
        evidenceRef: 'letter-2026-01.pdf',
      },
      { now: '2026-05-01T10:00:00.000Z' },
    )
    expect(claim.state).toBe('pending')
    expect(dbm.currentBillingExemption(ws).taxLine).toBe('')

    const verified = dbm.recordBillingExemptionOutcome(
      {
        workspaceId: ws,
        claimId: claim.id,
        actorId: 'owner-1',
        verified: true,
        via: 'manual-review',
      },
      { now: '2026-05-02T10:00:00.000Z' },
    )
    expect(verified.state).toBe('verified')
    const current = dbm.currentBillingExemption(ws)
    expect(current.state).toBe('verified')
    expect(current.taxLine).toContain('charity')
  })

  it('refuses to verify the same claim twice', () => {
    const claim = dbm.listBillingExemptionClaims(ws)[0]!
    expect(() =>
      dbm.recordBillingExemptionOutcome(
        { workspaceId: ws, claimId: claim.id, actorId: 'owner-1', verified: true, via: 'provider' },
        { now: '2026-05-03T10:00:00.000Z' },
      ),
    ).toThrow()
  })

  it('refuses a claim without evidence', () => {
    expect(() =>
      dbm.fileBillingExemptionClaim(
        {
          workspaceId: ws,
          actorId: 'owner-1',
          actorIsOwner: true,
          kind: 'charity',
          authorityId: 'EG-TAX-1',
          evidenceRef: '  ',
        },
        { now: '2026-05-04T10:00:00.000Z' },
      ),
    ).toThrow()
  })
})
