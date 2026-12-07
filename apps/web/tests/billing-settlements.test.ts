/**
 * Invoices settled by hand over HTTP (spec 15.64, MKP-001 to MKP-003).
 *
 * The invoice is a stored row. A hand mark is its own row on top of it: the list and the summary
 * read it as paid from the day the owner gave, `invoices.paid_at` stays the provider's fact, and a
 * removal appends a reversal so both events stay.
 */
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { createWorkspace, listInvoicesForWorkspace, recordInvoice } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'billing-settle-')), 'db.sqlite')

let H: {
  settlements: typeof import('@/server/handlers/billing/settlements/route')
  invoices: typeof import('@/server/handlers/billing/invoices/route')
  summary: typeof import('@/server/handlers/billing/summary/route')
}
let workspaceId: string
let overdueId: string
let creditNoteId: string
let providerPaidId: string
let overdueBefore = 0

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const anonymous = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const mark = (invoiceId: string, extra: Record<string, unknown> = {}) =>
  H.settlements.POST(
    req('billing/settlements', 'POST', {
      action: 'mark',
      workspaceId,
      invoiceId,
      method: 'bank-transfer',
      settledOn: '2026-12-02',
      confirmed: true,
      ...extra,
    }),
  )
const reverse = (invoiceId: string, extra: Record<string, unknown> = {}) =>
  H.settlements.POST(
    req('billing/settlements', 'POST', {
      action: 'reverse',
      workspaceId,
      invoiceId,
      reason: 'The transfer bounced.',
      confirmed: true,
      ...extra,
    }),
  )
const listRow = async (number: string) => {
  const body = await (
    await H.invoices.GET(req(`billing/invoices?workspaceId=${workspaceId}&year=2026`))
  ).json()
  return body.rows.find((r: { number: string }) => r.number === number)
}

beforeAll(async () => {
  H = {
    settlements: await import('@/server/handlers/billing/settlements/route'),
    invoices: await import('@/server/handlers/billing/invoices/route'),
    summary: await import('@/server/handlers/billing/summary/route'),
  }
  workspaceId = createWorkspace({
    name: 'Settle Study',
    creatorId: ownerActorId(),
    creatorEmail: 'owner@example.com',
    creatorLanguage: 'en',
  }).workspaceId
  const base = {
    workspaceId,
    periodStart: '2026-10-01',
    periodEnd: '2026-10-31',
    currency: 'USD',
    netMinor: 1000,
    taxMinor: 0,
    totalMinor: 1000,
    issuedAt: '2026-11-01T09:00:00.000Z',
    dueAt: '2026-11-15T09:00:00.000Z',
  }
  overdueId = recordInvoice({ ...base, number: 'INV-2026-0001' }).id
  creditNoteId = recordInvoice({
    ...base,
    number: 'CN-2026-0001',
    kind: 'credit_note',
    netMinor: -500,
    totalMinor: -500,
  }).id
  providerPaidId = recordInvoice({
    ...base,
    number: 'INV-2026-0002',
    paidAt: '2026-11-10T09:00:00.000Z',
  }).id
})

it('carries no step-up decision, and no proof stands between the owner and a mark (#3127)', async () => {
  const state = await (
    await H.settlements.GET(
      req(`billing/settlements?workspaceId=${workspaceId}&invoiceId=${overdueId}`),
    )
  ).json()
  // The gate is out of 0.1: the payload no longer carries a decision to arm, because nothing in this
  // tree can verify a credential. What is left in front of the write is the seat, the owner role and
  // the `confirmed` yes the tests below exercise.
  expect(state.stepUp).toBeUndefined()
  expect(state.settlements).toEqual([])
})

it('refuses an anonymous caller', async () => {
  expect(
    (await H.settlements.GET(anonymous(`billing/settlements?invoiceId=${overdueId}`))).status,
  ).toBe(401)
  expect(
    (await H.settlements.POST(anonymous('billing/settlements', 'POST', { action: 'mark' }))).status,
  ).toBe(401)
})

it('starts overdue, and a mark without the owner confirming is refused and writes nothing', async () => {
  expect((await listRow('INV-2026-0001')).paymentState.state).toBe('overdue')
  overdueBefore = (
    await (await H.summary.GET(req(`billing/summary?workspaceId=${workspaceId}&year=2026`))).json()
  ).counts.overdue
  const refused = await mark(overdueId, { confirmed: false })
  expect(refused.status).toBe(400)
  const state = await (
    await H.settlements.GET(
      req(`billing/settlements?workspaceId=${workspaceId}&invoiceId=${overdueId}`),
    )
  ).json()
  expect(state.payState).toBe('unpaid')
  expect(state.settlements).toEqual([])
})

it('refuses a future day, an unknown method and unknown fields', async () => {
  expect((await mark(overdueId, { settledOn: '2999-01-01' })).status).toBe(400)
  expect((await mark(overdueId, { method: 'crypto' })).status).toBe(400)
  expect((await mark(overdueId, { paidAt: '2026-01-01' })).status).toBe(400)
})

it('refuses an invoice that is not in this workspace and a credit note', async () => {
  expect((await mark('inv_does_not_exist')).status).toBe(400)
  expect((await mark(creditNoteId)).status).toBe(400)
})

it('refuses a provider-paid invoice: there is nothing to settle', async () => {
  expect((await mark(providerPaidId)).status).toBe(400)
})

it('marks the invoice: the list and summary read it paid from that day, paid_at stays null', async () => {
  const res = await mark(overdueId, { referenceNote: '  wire 4471  ' })
  expect(res.status).toBe(201)
  const body = await res.json()
  expect(body.state.payState).toBe('hand-settled')
  expect(body.settlement).toMatchObject({
    kind: 'settlement',
    method: 'bank-transfer',
    settledOn: '2026-12-02',
    referenceNote: 'wire 4471',
  })

  const row = await listRow('INV-2026-0001')
  expect(row.paymentState.state).toBe('paid')
  expect(row.handSettledOn).toBe('2026-12-02')
  expect(row.invoiceId).toBe(overdueId)

  const stored = listInvoicesForWorkspace(workspaceId).find((i) => i.id === overdueId)
  expect(stored?.paidAt).toBeNull()

  const summary = await (
    await H.summary.GET(req(`billing/summary?workspaceId=${workspaceId}&year=2026`))
  ).json()
  // The credit note is unpaid and past its date too, so it still counts; the marked invoice does not.
  expect(summary.counts.overdue).toBe(overdueBefore - 1)
})

it('refuses a second mark on an already settled invoice', async () => {
  expect((await mark(overdueId)).status).toBe(400)
})

it('removing the mark needs a reason, appends a reversal and keeps both events', async () => {
  expect((await reverse(overdueId, { reason: '   ' })).status).toBe(400)
  expect((await reverse(overdueId, { confirmed: false })).status).toBe(400)
  const res = await reverse(overdueId)
  expect(res.status).toBe(200)
  expect((await res.json()).state.payState).toBe('unpaid')

  expect((await listRow('INV-2026-0001')).paymentState.state).toBe('overdue')
  const history = await (
    await H.settlements.GET(
      req(`billing/settlements?workspaceId=${workspaceId}&invoiceId=${overdueId}`),
    )
  ).json()
  expect(history.settlements.map((s: { kind: string }) => s.kind)).toEqual([
    'settlement',
    'settlement-reversal',
  ])
  // Nothing to remove any more.
  expect((await reverse(overdueId)).status).toBe(400)
  // And it can be marked again; the order of events is kept.
  expect((await mark(overdueId, { settledOn: '2026-12-03' })).status).toBe(201)
  expect((await listRow('INV-2026-0001')).handSettledOn).toBe('2026-12-03')
})

it('writes an audit entry for the mark and the removal', async () => {
  const { getDb, workspaceAuditLog } = await import('@learning-hub/db')
  const { eq } = await import('drizzle-orm')
  const actions = getDb()
    .select()
    .from(workspaceAuditLog)
    .where(eq(workspaceAuditLog.workspaceId, workspaceId))
    .all()
    .map((e) => e.action)
  expect(actions).toContain('billing.invoice.settled_by_hand')
  expect(actions).toContain('billing.invoice.settlement_reversed')
  // No step-up row is claimed, because none was taken: the trail says what happened, and a
  // `billing.money.step_up_proved` entry here would be a record of a proof this release cannot take.
  expect(actions).not.toContain('billing.money.step_up_proved')
})
