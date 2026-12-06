/**
 * The audit export asks for `audit.read` (#4793).
 *
 * `GET /api/admin/audit-export` lists who took the audit log out, when and over which range, and
 * `POST` hands the log itself out as a CSV. Neither asked for a capability: both called
 * `requirePrincipal(req)` and nothing else, so a key holding only `page:read` read the list (200) and
 * reached the export. A key minted by the owner is an owner principal
 * (`packages/core/src/auth/principal.ts:223`), so `requirePrincipal` on its own admits it, and the
 * two repo-wide sweeps only ever see an anonymous 401 or the owner's `*`.
 *
 * `audit.read` is the capability the rest of the console asks for (`admin/workspaces`,
 * `admin/audit`), and no scope in `packages/core/src/publicapi/scopes.ts` grants it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-audit-export-')), 'test.db')

const pin = vi.hoisted(() => ({ workspaceId: 'ws-test' }))

vi.mock('@learning-hub/db', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db')>()
  return {
    ...real,
    principalLookup: () => {
      const lookup = real.principalLookup()
      return {
        ...restrictedPrincipalLookup(lookup, {
          scopes: ['page:read'],
          workspaceId: pin.workspaceId,
        }),
        actorOwnsOrBelongs: lookup.actorOwnsOrBelongs,
      }
    },
  }
})

const ORIGIN = 'http://localhost'

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let route: typeof import('@/server/handlers/admin/audit-export/route')
let workspaceId: string
let memberId: string

const asKey = (path: string, method: string, body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...restrictedBearerHeaders(ORIGIN), 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const exportBody = () => ({
  workspaceId,
  actorId: memberId,
  from: '2026-12-01',
  to: '2026-12-06',
})

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Audit export',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  pin.workspaceId = workspaceId
  memberId = store
    .getDb()
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((row) => row.workspaceId === workspaceId)!.id
  route = await import('@/server/handlers/admin/audit-export/route')
})

const refusal = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

describe('a key without audit.read', () => {
  it('cannot list the past audit exports', async () => {
    await refusal(
      await route.GET(asKey(`/api/admin/audit-export?workspaceId=${workspaceId}`, 'GET')),
    )
  })

  it('cannot export the audit log', async () => {
    await refusal(await route.POST(asKey('/api/admin/audit-export', 'POST', exportBody())))
  })
})

describe('the owner', () => {
  it('reads the list of past exports', async () => {
    const res = await route.GET(owner.request(`/api/admin/audit-export?workspaceId=${workspaceId}`))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ exports: [] })
  })

  it('exports the log as a CSV', async () => {
    const res = await route.POST(
      owner.request('/api/admin/audit-export', { method: 'POST', json: exportBody() }),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/csv')
  })
})
