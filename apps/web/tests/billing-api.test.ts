/**
 * The billing screen over HTTP (spec 15, BIL-001, BIL-003, IVL-001, IVL-003, YBS-001).
 *
 * One workspace, in the order a real one goes through: the guards, the settings section where the
 * currency writes once and then needs support while the timezone stays editable, the first invoice
 * recorded, and then the summary and the list read from that stored row.
 */
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { createWorkspace, recordInvoice } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'billing-api-')), 'db.sqlite')

let H: {
  summary: typeof import('@/server/handlers/billing/summary/route')
  invoices: typeof import('@/server/handlers/billing/invoices/route')
  settings: typeof import('@/server/handlers/billing/settings/route')
}
let workspaceId: string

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

beforeAll(async () => {
  H = {
    summary: await import('@/server/handlers/billing/summary/route'),
    invoices: await import('@/server/handlers/billing/invoices/route'),
    settings: await import('@/server/handlers/billing/settings/route'),
  }
  // A workspace created through the admin repo, so the owner holds a seat: billing belongs to a
  // workspace someone is a member of, not to a page workspace with no member row.
  const created = createWorkspace({
    name: 'Northwind Study',
    creatorId: ownerActorId(),
    creatorEmail: 'owner@example.com',
    creatorLanguage: 'en',
  })
  workspaceId = created.workspaceId
})

it('refuses an anonymous caller on every billing route', async () => {
  const scope = `workspaceId=${workspaceId}`
  expect((await H.summary.GET(anonymous(`billing/summary?${scope}`))).status).toBe(401)
  expect((await H.invoices.GET(anonymous(`billing/invoices?${scope}`))).status).toBe(401)
  expect((await H.settings.GET(anonymous(`billing/settings?${scope}`))).status).toBe(401)
  expect(
    (
      await H.settings.POST(
        anonymous(`billing/settings?${scope}`, 'POST', {
          key: 'billingTimezone',
          value: 'Africa/Cairo',
        }),
      )
    ).status,
  ).toBe(401)
})

it('shows a new workspace with nothing billed and nothing due', async () => {
  const body = await (
    await H.summary.GET(req(`billing/summary?workspaceId=${workspaceId}&year=2026`))
  ).json()
  expect(body.canRead).toBe(true)
  expect(body.recordOnly).toBe(true)
  expect(body.currency).toBe('USD')
  expect(body.timeZone).toBe('UTC')
  expect(body.seats.used).toBeGreaterThanOrEqual(1)
  expect(body.counts.invoices).toBe(0)
  expect(body.nextDueOn).toBeNull()
  expect(body.summary.ok).toBe(true)
  expect(body.summary.subtotals).toEqual([])
})

it('writes the timezone, and the currency once, then sends the currency to support', async () => {
  const before = await (
    await H.settings.GET(req(`billing/settings?workspaceId=${workspaceId}`))
  ).json()
  expect(before.currencyEditable).toBe(true)
  expect(before.invoiceCount).toBe(0)

  const tz = await H.settings.POST(
    req(`billing/settings?workspaceId=${workspaceId}`, 'POST', {
      key: 'billingTimezone',
      value: 'Africa/Cairo',
    }),
  )
  expect(tz.status).toBe(200)
  const afterTz = await (
    await H.settings.GET(req(`billing/settings?workspaceId=${workspaceId}`))
  ).json()
  expect(afterTz.timeZone).toBe('Africa/Cairo')

  const cur = await H.settings.POST(
    req(`billing/settings?workspaceId=${workspaceId}`, 'POST', {
      key: 'billingCurrency',
      value: 'EGP',
    }),
  )
  expect(cur.status).toBe(200)
  expect(
    (await (await H.settings.GET(req(`billing/settings?workspaceId=${workspaceId}`))).json())
      .currency,
  ).toBe('EGP')

  const bad = await H.settings.POST(
    req(`billing/settings?workspaceId=${workspaceId}`, 'POST', {
      key: 'billingCurrency',
      value: 'egp',
    }),
  )
  // An invalid value is the caller's input, so it is the project's 400, not a conflict.
  expect(bad.status).toBe(400)
})

it('reads the summary from the stored row once an invoice exists', async () => {
  recordInvoice(
    {
      workspaceId,
      number: 'INV-2026-0100',
      periodStart: '2026-11-01',
      periodEnd: '2026-11-30',
      currency: 'EGP',
      netMinor: 10_000,
      taxMinor: 1_400,
      totalMinor: 11_400,
      issuedAt: '2026-12-01T09:00:00.000Z',
      dueAt: '2099-12-15T09:00:00.000Z',
    },
    {},
  )

  const body = await (
    await H.summary.GET(req(`billing/summary?workspaceId=${workspaceId}&year=2026`))
  ).json()
  expect(body.counts.invoices).toBe(1)
  expect(body.counts.due).toBe(1)
  expect(body.nextDueOn).toBe('2099-12-15')
  expect(body.summary.subtotals).toHaveLength(1)
  expect(body.summary.subtotals[0]).toMatchObject({ currency: 'EGP', gross: '114.00 EGP' })

  // Once an invoice exists the currency is a support action, and the settings say so.
  const locked = await H.settings.POST(
    req(`billing/settings?workspaceId=${workspaceId}`, 'POST', {
      key: 'billingCurrency',
      value: 'USD',
    }),
  )
  expect(locked.status).toBe(422)
  expect((await locked.json()).code).toBe('billing.currency.support_only')
  expect(
    (await (await H.settings.GET(req(`billing/settings?workspaceId=${workspaceId}`))).json())
      .currencyEditable,
  ).toBe(false)
})

it('lists the invoice with its derived payment state', async () => {
  const body = await (
    await H.invoices.GET(req(`billing/invoices?workspaceId=${workspaceId}&year=2026`))
  ).json()
  expect(body.totalCount).toBe(1)
  expect(body.rows[0]).toMatchObject({
    number: 'INV-2026-0100',
    issuedOn: '2026-12-01',
    currency: 'EGP',
    amountMinor: 11_400,
  })
  expect(body.rows[0].paymentState.state).toBe('due')

  const paid = await (
    await H.invoices.GET(req(`billing/invoices?workspaceId=${workspaceId}&status=paid`))
  ).json()
  expect(paid.totalCount).toBe(0)
})

it('finds the caller their own workspace when none is named', async () => {
  const body = await (await H.summary.GET(req('billing/summary'))).json()
  expect(body.workspaceId).toBe(workspaceId)
  expect(body.canRead).toBe(true)
})
