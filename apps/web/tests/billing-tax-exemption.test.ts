/**
 * The owner's tax-exemption claim over HTTP (spec 15.45, TXE-001): the owner files and reads, the
 * claim starts pending, and no request the owner can send verifies it.
 */
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { createWorkspace } from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'billing-txe-')), 'db.sqlite')

let H: { route: typeof import('@/server/handlers/billing/tax-exemption/route') }
let workspaceId: string

const req = (method = 'GET', body?: unknown, path = 'billing/tax-exemption') =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  H = { route: await import('@/server/handlers/billing/tax-exemption/route') }
  workspaceId = createWorkspace({
    name: 'Exempt Study',
    creatorId: ownerActorId(),
    creatorEmail: 'owner@example.com',
    creatorLanguage: 'en',
  }).workspaceId
})

it('refuses an anonymous caller', async () => {
  expect(
    (await H.route.GET(new Request('http://localhost/api/billing/tax-exemption'))).status,
  ).toBe(401)
})

it('files a claim pending, and invoices are still charged as usual', async () => {
  const res = await H.route.POST(
    req('POST', {
      workspaceId,
      kind: 'nonprofit',
      authorityId: 'EG-NGO-4471',
      evidenceRef: 'vault://exemption.pdf',
    }),
  )
  expect(res.status).toBe(201)
  const body = await res.json()
  expect(body.claim).toMatchObject({ state: 'pending', verifiedAt: null })
  expect(body.pending).toBe(true)
  expect(body.chargedAs).toEqual({ namesExemption: false, line: '' })
})

it('refuses a claim without evidence, and a second claim while one waits', async () => {
  const base = { workspaceId, kind: 'nonprofit', authorityId: 'EG-NGO-4471' }
  expect((await H.route.POST(req('POST', { ...base, evidenceRef: '' }))).status).toBe(400)
  expect(
    (await H.route.POST(req('POST', { ...base, evidenceRef: 'vault://again.pdf' }))).status,
  ).toBe(400)
})

it('has no way for the owner to verify their own claim', async () => {
  const sent = await H.route.POST(
    req('POST', {
      workspaceId,
      kind: 'nonprofit',
      authorityId: 'EG-NGO-4471',
      evidenceRef: 'vault://x.pdf',
      state: 'verified',
    }),
  )
  expect(sent.status).toBe(400)
  const list = await (
    await H.route.GET(req('GET', undefined, `billing/tax-exemption?workspaceId=${workspaceId}`))
  ).json()
  expect(list.claims.every((c: { state: string }) => c.state === 'pending')).toBe(true)
  expect(list.chargedAs.namesExemption).toBe(false)
})
