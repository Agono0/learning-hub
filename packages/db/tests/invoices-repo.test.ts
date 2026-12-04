/**
 * The billing screen's storage (spec 15, BIL-001, BIL-003, IVL-001, YBS-001): an invoice is one row
 * with its lines written in the same transaction, the list surface reads a row's gross total and
 * issue date, and the year's roll-up comes from the stored rows and splits by currency instead of
 * converting.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildSummary } from '@learning-hub/core/billing/annual-summary'
import { listInvoices } from '@learning-hub/core/billing/invoice-list'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import {
  asListable,
  asSummaryInvoice,
  getInvoiceWithLines,
  invoicesForYear,
  listInvoicesForWorkspace,
  recordInvoice,
} from '../src/repos/invoices'

let db: LearningHubDB
const ws = 'ws-billing'
const now = '2026-12-04T00:00:00.000Z'

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'invoices-')), 'db.sqlite') })
  setDb(db)
})

const base = {
  workspaceId: ws,
  currency: 'EGP',
  periodStart: '2026-11-01',
  periodEnd: '2026-11-30',
  netMinor: 10_000,
  taxMinor: 1_400,
  totalMinor: 11_400,
}

describe('BIL-001 an invoice and its lines', () => {
  it('records the invoice and its lines together, and reads them back', () => {
    const saved = recordInvoice(
      {
        ...base,
        number: 'INV-2026-0001',
        issuedAt: '2026-12-01T09:00:00.000Z',
        dueAt: '2026-12-15T09:00:00.000Z',
        buyerReference: 'PO-77',
        lines: [
          { description: 'Workspace, 12 seats', quantity: 12, unitMinor: 500, amountMinor: 6_000 },
          { description: 'Extra storage', amountMinor: 4_000 },
        ],
      },
      { db, now },
    )
    expect(saved.number).toBe('INV-2026-0001')

    const read = getInvoiceWithLines(ws, saved.id, { db })
    expect(read).not.toBeNull()
    expect(read!.invoice.totalMinor).toBe(11_400)
    expect(read!.invoice.buyerReference).toBe('PO-77')
    expect(read!.lines).toHaveLength(2)
    expect(read!.lines[0]).toMatchObject({ description: 'Workspace, 12 seats', quantity: 12 })
    expect(read!.lines[1]).toMatchObject({ amountMinor: 4_000 })
  })

  it('refuses a second invoice with the same number in one workspace', () => {
    recordInvoice(
      { ...base, number: 'INV-2026-0002', issuedAt: '2026-12-01T09:00:00.000Z' },
      { db, now },
    )
    expect(() =>
      recordInvoice(
        { ...base, number: 'INV-2026-0002', issuedAt: '2026-12-02T09:00:00.000Z' },
        { db, now },
      ),
    ).toThrow()
  })
})

describe('IVL-001 the list surface reads the rows', () => {
  it('orders newest first and pages with a total count', () => {
    recordInvoice({ ...base, number: 'INV-1', issuedAt: '2026-10-01T09:00:00.000Z' }, { db, now })
    recordInvoice({ ...base, number: 'INV-2', issuedAt: '2026-12-01T09:00:00.000Z' }, { db, now })
    const rows = listInvoicesForWorkspace(ws, { db }).map(asListable)
    const page = listInvoices(rows, { status: null, search: '', page: 1, pageSize: 25 })
    expect(page.totalCount).toBe(2)
    expect(page.rows.map((r) => r.number)).toEqual(['INV-2', 'INV-1'])
    expect(page.rows[0]!.amountMinor).toBe(11_400)
    expect(page.rows[0]!.issuedOn).toBe('2026-12-01')
  })
})

describe('YBS-001 the year comes from the rows', () => {
  it('adds the year up and splits a currency change instead of converting', () => {
    recordInvoice({ ...base, number: 'INV-A', issuedAt: '2026-03-01T09:00:00.000Z' }, { db, now })
    recordInvoice(
      {
        ...base,
        number: 'INV-B',
        currency: 'USD',
        netMinor: 20_000,
        taxMinor: 0,
        totalMinor: 20_000,
        issuedAt: '2026-07-01T09:00:00.000Z',
      },
      { db, now },
    )
    // A credit note stays its own line with its effect on the totals (rule 3).
    recordInvoice(
      {
        ...base,
        number: 'CN-1',
        kind: 'credit_note',
        netMinor: -5_000,
        taxMinor: -700,
        totalMinor: -5_700,
        issuedAt: '2026-08-01T09:00:00.000Z',
      },
      { db, now },
    )
    recordInvoice(
      { ...base, number: 'INV-2025', issuedAt: '2025-12-31T09:00:00.000Z' },
      { db, now },
    )

    const rows2026 = invoicesForYear(ws, 2026, { db })
    expect(rows2026.map((r) => r.number)).toEqual(['INV-A', 'INV-B', 'CN-1'])

    const summary = buildSummary({
      year: 2026,
      billingTimezone: 'Africa/Cairo',
      invoices: rows2026.map(asSummaryInvoice),
      actorRole: 'owner',
    })
    expect(summary.ok).toBe(true)
    if (!summary.ok) return
    expect(summary.splitByCurrency).toBe(true)
    expect(summary.subtotals.map((s) => s.currency).sort()).toEqual(['EGP', 'USD'])
    const egp = summary.subtotals.find((s) => s.currency === 'EGP')!
    // 10_000 + (-5_000) net, 1_400 + (-700) tax, 11_400 + (-5_700) gross.
    expect(egp.net).toBe('50.00 EGP')
    expect(egp.tax).toBe('7.00 EGP')
    expect(egp.gross).toBe('57.00 EGP')
    expect(egp.invoiceCount).toBe(2)
  })

  it('says a year with no invoices has none', () => {
    const summary = buildSummary({
      year: 2019,
      billingTimezone: 'UTC',
      invoices: [],
      actorRole: 'owner',
    })
    expect(summary.ok).toBe(true)
    if (!summary.ok) return
    expect(summary.emptyLine).toMatch(/No invoices/)
  })
})
