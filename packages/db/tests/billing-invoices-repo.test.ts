/**
 * Billing storage (unit C5): the number sequence inside the issuing transaction, the tax line stored
 * as the provider stated it, the void that keeps the number, the year summary computed from the rows,
 * and the recorded gap.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

const dbPath = join(mkdtempSync(join(tmpdir(), 'lh-billing-')), 'b.db')

let dbm: typeof import('../src/index')

beforeAll(async () => {
  process.env.LEARNING_HUB_DB = dbPath
  dbm = await import('../src/index')
  await dbm.initDb({ path: dbPath })
})

const ws = 'ws-billing-1'

type IssueInput = Parameters<typeof dbm.issueInvoice>[0]

function issue(now: string, overrides: Partial<IssueInput> = {}) {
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
      ...overrides,
    },
    { now },
  )
}

describe('billing invoices', () => {
  it('numbers the first invoice one and the next one after it', () => {
    const first = issue('2026-03-01T10:00:00.000Z').invoice
    const second = issue('2026-03-02T10:00:00.000Z').invoice
    expect(first.number).toBe('LH-2026-000001')
    expect(first.sequence).toBe(1)
    expect(second.number).toBe('LH-2026-000002')
    expect(second.sequence).toBe(2)
    expect(second.subtotalMinor).toBe(5_000)
  })

  it('stores the provider tax as returned, and the total adds it once', () => {
    const invoice = issue('2026-03-03T10:00:00.000Z').invoice
    expect(invoice.taxAssessed).toBe(true)
    expect(invoice.taxMinor).toBe(700)
    expect(invoice.taxRatePercent).toBe(14)
    expect(invoice.totalMinor).toBe(5_700)
    expect(invoice.taxBasisNote).toContain('billing address')
  })

  it('stores "not assessed" rather than a zero when the provider returned nothing', () => {
    const invoice = issue('2026-03-04T10:00:00.000Z', { providerTax: null }).invoice
    expect(invoice.taxAssessed).toBe(false)
    expect(invoice.taxMinor).toBe(0)
    expect(invoice.taxRatePercent).toBeNull()
    expect(invoice.taxBasisNote).toContain('not a zero rate')
  })

  it('refuses a one-off with no reason, before any number is taken', () => {
    const before = dbm.listInvoices(ws).length
    expect(() => issue('2026-03-04T12:00:00.000Z', { reason: '   ' })).toThrow()
    expect(dbm.listInvoices(ws)).toHaveLength(before)
  })

  it('voids an unpaid invoice, keeps the row and its number, and never reuses the number', () => {
    const target = issue('2026-03-05T10:00:00.000Z').invoice
    const { invoice } = dbm.voidInvoice(
      {
        workspaceId: ws,
        actorId: 'owner-1',
        invoiceId: target.id,
        actorIsOwner: true,
        reauthenticated: true,
        reason: 'duplicate issue',
      },
      { now: '2026-03-06T10:00:00.000Z' },
    )
    expect(invoice.status).toBe('void')
    expect(invoice.number).toBe(target.number)
    expect(invoice.voidReason).toBe('duplicate issue')
    const next = issue('2026-03-07T10:00:00.000Z').invoice
    expect(next.sequence).toBe(target.sequence + 1)
  })

  it('refuses a void without reauthentication', () => {
    const target = issue('2026-03-08T10:00:00.000Z').invoice
    expect(() =>
      dbm.voidInvoice(
        {
          workspaceId: ws,
          actorId: 'owner-1',
          invoiceId: target.id,
          actorIsOwner: true,
          reauthenticated: false,
          reason: 'duplicate',
        },
        { now: '2026-03-08T11:00:00.000Z' },
      ),
    ).toThrow()
  })

  it('summarises the year from the stored rows, with a void as its own line', () => {
    const summary = dbm.invoiceYearSummary({ workspaceId: ws, year: 2026, timeZone: 'UTC' })
    expect(summary.empty).toBe(false)
    expect(summary.lines.length).toBeGreaterThan(0)
    expect(summary.lines.some((l) => l.kind === 'void')).toBe(true)
    const currency = summary.subtotals[0]!
    const gross = summary.lines.reduce((n, l) => n + l.effectMinor, 0)
    expect(currency.grossMinor).toBe(gross)
    expect(summary.stored).toBe(false)
  })

  it('records a gap with its reason and reports the sequences it explains', () => {
    dbm.recordNumberGap({
      workspaceId: ws,
      number: 'LH-2026-000003',
      sequence: 3,
      reason: 'erasure',
      recordedOn: '2026-04-01',
    })
    const report = dbm.numberGapReport(ws)
    expect(report.gaps.some((g) => g.reason === 'erasure')).toBe(true)
    expect(Array.isArray(report.unexplained)).toBe(true)
  })

  it('reads a profile with stated defaults, and keeps the payment description it is given', () => {
    const empty = dbm.getBillingProfile('ws-untouched')
    expect(empty.period).toBe('monthly')
    expect(empty.payment).toBeNull()
    const saved = dbm.saveBillingProfile({
      workspaceId: ws,
      actorId: 'owner-1',
      patch: {
        payment: {
          providerName: 'provider',
          brand: 'Visa',
          last4: '4242',
          expMonth: 4,
          expYear: 2027,
        },
        period: 'annual',
        planAmountMinor: 120_000,
      },
    })
    expect(saved.period).toBe('annual')
    expect(saved.payment?.last4).toBe('4242')
    expect(dbm.getBillingProfile(ws).payment?.last4).toBe('4242')
  })
})
