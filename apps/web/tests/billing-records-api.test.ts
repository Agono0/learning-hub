/**
 * The billing records surface over HTTP (spec 15: SEL-001, NUM-001, OTC-001, TAX-001, VOD-001).
 *
 * The route reads the workspace's own settings, hands them to the rule modules in
 * `@learning-hub/core/billing/records`, and writes the stored rows. This test is also the wiring
 * test for those modules: it reaches them through the route and the registry, not by importing them.
 */
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { createWorkspace, listMembers, setWorkspaceSetting } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'billing-records-')), 'db.sqlite')

let route: typeof import('@/server/handlers/billing/records/route')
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

const issue = (extra: Record<string, unknown> = {}) =>
  route.POST(
    req('billing/records', 'POST', {
      action: 'issue',
      workspaceId,
      lines: [{ description: 'Annual plan', amountMinor: 12_000 }],
      providerTax: { ratePercent: 14, baseMinor: 12_000, amountMinor: 1_680 },
      exemption: 'none',
      creditAppliedMinor: 0,
      buyerReference: 'PO-4411',
      language: null,
      prefix: 'INV',
      periodStart: '2026-12-01',
      periodEnd: '2026-12-31',
      dueOn: '2026-12-31',
      confirmed: true,
      ...extra,
    }),
  )

const setSeller = (key: string, value: string) =>
  setWorkspaceSetting({
    workspaceId,
    actorId: listMembers(workspaceId).find((m) => m.role === 'owner')?.id ?? '',
    key,
    value,
  })

beforeAll(async () => {
  route = await import('@/server/handlers/billing/records/route')
  workspaceId = createWorkspace({
    name: 'Records Study',
    creatorId: ownerActorId(),
    creatorEmail: 'owner@example.com',
    creatorLanguage: 'en',
  }).workspaceId
})

it('refuses an anonymous caller', async () => {
  const res = await route.GET(new Request('http://localhost/api/billing/records'))
  expect(res.status).toBe(401)
})

it('says the seller block is incomplete and refuses to number a document', async () => {
  const screen = await (await route.GET(req(`billing/records?workspaceId=${workspaceId}`))).json()
  expect(screen.identity.seller.ok).toBe(false)
  expect(screen.identity.seller.missing).toContain('legalName')
  expect(screen.records).toEqual([])

  const refused = await issue()
  expect(refused.status).toBe(422)
  expect((await refused.json()).error).toContain('seller block is missing')
})

it('refuses an issue the owner did not confirm', async () => {
  const res = await issue({ confirmed: false })
  expect(res.status).toBe(422)
})

it('numbers a record once the four seller settings are written, and lists it', async () => {
  setSeller('billingSellerLegalName', 'Agono Ltd')
  setSeller('billingSellerAddress', '12 Nile Street, Cairo')
  setSeller('billingSellerRegistration', 'CR-4411')
  setSeller('billingSellerContact', 'billing@agono.example')

  const res = await issue()
  expect(res.status).toBe(201)
  const body = await res.json()
  expect(body.invoice.number).toMatch(/^INV-\d{4}-\d{6}$/)
  expect(body.document.totalMinor).toBe(13_680)
  expect(body.document.buyerReference).toBe('PO-4411')

  const screen = await (await route.GET(req(`billing/records?workspaceId=${workspaceId}`))).json()
  expect(screen.identity.seller.ok).toBe(true)
  expect(screen.identity.seller.line).toBe('Agono Ltd')
  expect(screen.records).toHaveLength(1)
  expect(screen.records[0].number).toBe(body.invoice.number)
  expect(screen.canWrite).toBe(true)
})

it('continues the same sequence for the next record', async () => {
  const first = await (await route.GET(req(`billing/records?workspaceId=${workspaceId}`))).json()
  const second = await (await issue()).json()
  expect(second.invoice.number).not.toBe(first.records[0].number)
  expect(Number(second.invoice.number.slice(-6))).toBe(
    Number(first.records[0].number.slice(-6)) + 1,
  )
})

it('voids an un-paid record, keeps its row and number, and refuses a second void', async () => {
  const list = await (await route.GET(req(`billing/records?workspaceId=${workspaceId}`))).json()
  const target = list.records[0]
  const voided = await route.POST(
    req('billing/records', 'POST', {
      action: 'void',
      workspaceId,
      invoiceId: target.id,
      reason: 'Entered twice.',
      reauthenticated: true,
      confirmed: true,
    }),
  )
  expect(voided.status).toBe(200)
  const after = await (await route.GET(req(`billing/records?workspaceId=${workspaceId}`))).json()
  const row = after.records.find((r: { id: string }) => r.id === target.id)
  expect(row.number).toBe(target.number)
  expect(row.state).toBe('void')
  const again = await route.POST(
    req('billing/records', 'POST', {
      action: 'void',
      workspaceId,
      invoiceId: target.id,
      reason: 'Again.',
      reauthenticated: true,
      confirmed: true,
    }),
  )
  expect(again.status).toBe(422)
})

it('answers a refusal in the language the caller asked for', async () => {
  const other = createWorkspace({
    name: 'Records Arabic',
    slug: 'records-arabic',
    creatorId: ownerActorId(),
    creatorEmail: 'owner@example.com',
    creatorLanguage: 'ar',
  }).workspaceId
  const res = await route.POST(
    new Request('http://localhost/api/billing/records', {
      method: 'POST',
      headers: {
        ...ownerHeaders(),
        'content-type': 'application/json',
        'accept-language': 'ar-EG,ar;q=0.9',
      },
      body: JSON.stringify({
        action: 'issue',
        workspaceId: other,
        lines: [{ description: 'Annual plan', amountMinor: 12_000 }],
        providerTax: null,
        exemption: 'none',
        creditAppliedMinor: 0,
        buyerReference: '',
        language: null,
        prefix: 'INV',
        periodStart: '2026-12-01',
        periodEnd: '2026-12-31',
        dueOn: null,
        confirmed: true,
      }),
    }),
  )
  expect(res.status).toBe(422)
  const body = await res.json()
  expect(body.error).toContain('بيانات البائع')
  // The keys travel with the sentence, so a log or a test reads structure rather than prose.
  expect(body.detail[0].key).toBe('billing.records.refusal.seller')
})

it('is registered on the API registry, so the app can reach it', async () => {
  const { readFileSync } = await import('node:fs')
  const registry = readFileSync(join(__dirname, '../src/hub/handlers-registry.ts'), 'utf8')
  expect(registry).toContain("add('billing/records'")
})
