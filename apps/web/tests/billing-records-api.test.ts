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
import { beforeAll, expect, it, vi } from 'vitest'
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

const voidBody = (invoiceId: string) => ({
  action: 'void',
  workspaceId,
  invoiceId,
  reason: 'Entered twice.',
  reauthenticated: true,
  confirmed: true,
})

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

it('carries no step-up decision, and a void is refused without the reauthenticated yes (#3127)', async () => {
  const list = await (await route.GET(req(`billing/records?workspaceId=${workspaceId}`))).json()
  const target = list.records[0]
  // The gate is out of 0.1, so the payload carries no decision to arm.
  expect(list.stepUp).toBeUndefined()

  // What still stands in front of the write is the rule module's own check: `void` refuses a caller
  // that does not assert a fresh sign-in, and that refusal is not the step-up gate.
  const refused = await route.POST(
    req('billing/records', 'POST', { ...voidBody(target.id), reauthenticated: false }),
  )
  expect(refused.status).toBe(422)
  expect((await refused.json()).code).toBe('billing.records.void_refused')

  const after = await (await route.GET(req(`billing/records?workspaceId=${workspaceId}`))).json()
  const row = after.records.find((r: { id: string }) => r.id === target.id)
  expect(row.state).not.toBe('void')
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

it('records a correction on the owner confirmed yes, with no proof step (#3127)', async () => {
  const list = await (await route.GET(req(`billing/records?workspaceId=${workspaceId}`))).json()
  const target = list.records.find((r: { state: string }) => r.state !== 'void')
  const body = {
    action: 'correct',
    workspaceId,
    invoiceId: target.id,
    reason: 'wrong-plan',
    correctedAmountMinor: 1_000,
    correctedPosition: 'the plan line',
    confirmed: true,
  }
  // Step-up is out of 0.1, so the write is not refused for a missing proof: the seat, the owner role
  // and the confirmed yes are what stand in front of it.
  const saved = await route.POST(req('billing/records', 'POST', body))
  expect(saved.status).toBe(201)
  expect((await saved.json()).action).toBe('correct')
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

it('rolls the void back when its audit row cannot be written', async () => {
  const list = await (await route.GET(req(`billing/records?workspaceId=${workspaceId}`))).json()
  const target = list.records.find(
    (r: { state: string; kind: string }) => r.state !== 'void' && r.kind === 'invoice',
  )
  expect(target).toBeTruthy()

  const trail = await import('@learning-hub/db/repos/workspace-audit-trail')
  // The status change and the row that explains it are one transaction: when the trail cannot be
  // written, the change may not survive it.
  const spy = vi.spyOn(trail, 'appendAuditEvent')
  spy.mockImplementationOnce(() => {
    throw new Error('the audit store is down')
  })
  try {
    const res = await route.POST(req('billing/records', 'POST', voidBody(target.id)))
    expect(res.status).toBeGreaterThanOrEqual(500)
  } finally {
    spy.mockRestore()
  }

  const after = await (await route.GET(req(`billing/records?workspaceId=${workspaceId}`))).json()
  expect(after.records.find((r: { id: string }) => r.id === target.id).state).not.toBe('void')
  // The domain row the first call did write is gone with it, so the trail has no void to explain.
  const { getDb, workspaceAuditLog } = await import('@learning-hub/db')
  const { eq } = await import('drizzle-orm')
  const left = getDb()
    .select()
    .from(workspaceAuditLog)
    .where(eq(workspaceAuditLog.workspaceId, workspaceId))
    .all()
    .filter((e) => e.action === 'billing.invoice.voided' && e.target === target.id)
  expect(left).toEqual([])
})

it('records the void and the correction on the trail', async () => {
  const list = await (await route.GET(req(`billing/records?workspaceId=${workspaceId}`))).json()
  const target = list.records.find(
    (r: { state: string; kind: string }) => r.state !== 'void' && r.kind === 'invoice',
  )
  expect((await route.POST(req('billing/records', 'POST', voidBody(target.id)))).status).toBe(200)

  const { getDb, workspaceAuditLog } = await import('@learning-hub/db')
  const { eq } = await import('drizzle-orm')
  const rows = getDb()
    .select()
    .from(workspaceAuditLog)
    .where(eq(workspaceAuditLog.workspaceId, workspaceId))
    .all()

  // The two writes that had no domain row: the invoice became void, and a credit note was created.
  const voided = rows.find((e) => e.action === 'billing.invoice.voided' && e.target === target.id)
  expect(voided).toBeTruthy()
  expect((voided?.newValue as { reason?: string } | null)?.reason).toBe('Entered twice.')
  const corrected = rows.find((e) => e.action === 'billing.invoice.corrected')
  expect(corrected).toBeTruthy()
  expect((corrected?.newValue as { corrects?: string } | null)?.corrects).toMatch(/^INV-/)

  // No step-up row is claimed, because none was taken (#3127).
  expect(rows.some((e) => e.action === 'billing.money.step_up_proved')).toBe(false)
})

it('is registered on the API registry, so the app can reach it', async () => {
  const { readFileSync } = await import('node:fs')
  const registry = readFileSync(join(__dirname, '../src/hub/handlers-registry.ts'), 'utf8')
  expect(registry).toContain("add('billing/records'")
})
