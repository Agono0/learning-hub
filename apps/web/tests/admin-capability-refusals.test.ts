/**
 * The admin console reads and writes that declare a capability refuse a key that lacks it.
 *
 * This is the rest of the destructive set's neighbourhood: the routes under `admin/` that name a
 * workspace capability. Their capabilities are all admin-only (`members.read`, `settings.workspace`,
 * `audit.read`), and `packages/core/src/publicapi/scopes.ts` deliberately has no scope that grants
 * any of them (`ADMIN_ONLY_RESOURCES` names member, key, export and role), so a key is refused
 * whatever scopes it carries.
 *
 * Why the refusals needed proving at all: the two repo-wide sweeps reach these routes only as an
 * anonymous 401 or as the owner's session, which holds `*`. A capability line deleted from one of
 * them therefore left the whole suite green, and the route would then answer a key in the owner's
 * name - the same key that can be handed to an integration.
 *
 * Each case names the capability the route declares. The owner's session is asserted against two of
 * them, so the file cannot pass by refusing everyone.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-admin-caps-')), 'test.db')

const pin = vi.hoisted(() => ({ workspaceId: 'ws-test' }))

// The specifier is the deep module, not the package index: `apps/web/src/lib/auth.ts` imports
// `principalLookup` from `@learning-hub/db/repos/owner-auth` since 5e81df2a2, so a mock of the index
// intercepts nothing and the real lookup answers 401 `unknown_key` for the test bearer (#4821).
vi.mock('@learning-hub/db/repos/owner-auth', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db/repos/owner-auth')>()
  return {
    ...real,
    principalLookup: () => {
      const lookup = real.principalLookup()
      return {
        ...restrictedPrincipalLookup(lookup, {
          scopes: ['page:write'],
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
let workspaceId: string

const asKey = (path: string, method: string, body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...restrictedBearerHeaders(ORIGIN), 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Admin capabilities',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  pin.workspaceId = workspaceId
})

const query = () => `workspaceId=${workspaceId}&tz=UTC`

/** One case per route and method that declares a capability, named by the capability it asks for. */
async function cases(): Promise<[string, () => Promise<Response>][]> {
  const agreements = await import('@/server/handlers/admin/agreements/route')
  const compliance = await import('@/server/handlers/admin/compliance/route')
  const exportContext = await import('@/server/handlers/admin/export-context/route')
  const flags = await import('@/server/handlers/admin/flags/route')
  const health = await import('@/server/handlers/admin/health/route')
  const limitWarnings = await import('@/server/handlers/admin/limit-warnings/route')
  const members = await import('@/server/handlers/admin/members/route')
  const workspaceRules = await import('@/server/handlers/admin/workspace-rules/route')
  const identity = await import('@/server/handlers/admin/workspace/identity/route')
  const workspaces = await import('@/server/handlers/admin/workspaces/route')
  return [
    [
      'GET /api/admin/agreements (members.read)',
      () => agreements.GET(asKey(`/api/admin/agreements?${query()}`, 'GET')),
    ],
    [
      'POST /api/admin/agreements (settings.workspace)',
      () => agreements.POST(asKey('/api/admin/agreements', 'POST', { workspaceId, version: 1 })),
    ],
    [
      'GET /api/admin/compliance (settings.workspace)',
      () => compliance.GET(asKey(`/api/admin/compliance?${query()}`, 'GET')),
    ],
    [
      'GET /api/admin/export-context (members.read)',
      () => exportContext.GET(asKey('/api/admin/export-context', 'GET')),
    ],
    [
      'PATCH /api/admin/flags (settings.workspace)',
      () =>
        flags.PATCH(
          asKey('/api/admin/flags', 'PATCH', { workspaceId, name: 'any.flag', rolloutPercent: 10 }),
        ),
    ],
    [
      'GET /api/admin/health (members.read)',
      () => health.GET(asKey(`/api/admin/health?${query()}`, 'GET')),
    ],
    [
      'GET /api/admin/limit-warnings (members.read)',
      () => limitWarnings.GET(asKey(`/api/admin/limit-warnings?${query()}`, 'GET')),
    ],
    [
      'POST /api/admin/limit-warnings (members.read)',
      () =>
        limitWarnings.POST(
          asKey('/api/admin/limit-warnings', 'POST', { workspaceId, limitKey: 'any', tz: 'UTC' }),
        ),
    ],
    [
      'GET /api/admin/members (members.read)',
      () => members.GET(asKey(`/api/admin/members?${query()}`, 'GET')),
    ],
    [
      'GET /api/admin/workspace-rules (members.read)',
      () => workspaceRules.GET(asKey(`/api/admin/workspace-rules?${query()}`, 'GET')),
    ],
    [
      'POST /api/admin/workspace-rules (settings.workspace)',
      () =>
        workspaceRules.POST(
          asKey('/api/admin/workspace-rules', 'POST', { action: 'suspend', workspaceId }),
        ),
    ],
    [
      'PATCH /api/admin/workspace/identity (settings.workspace)',
      () =>
        identity.PATCH(
          asKey(`/api/admin/workspace/identity?${query()}`, 'PATCH', { name: 'Renamed by a key' }),
        ),
    ],
    [
      'GET /api/admin/workspaces (audit.read)',
      () => workspaces.GET(asKey('/api/admin/workspaces', 'GET')),
    ],
  ]
}

describe('a key is refused every admin route that declares a capability', () => {
  it('refuses each one with capability_missing', async () => {
    const refusals: string[] = []
    for (const [label, call] of await cases()) {
      const res = await call()
      if (res.status !== 403) {
        refusals.push(`${label}: ${res.status}`)
        continue
      }
      const body = (await res.json()) as { code?: string }
      if (body.code !== 'capability_missing') refusals.push(`${label}: ${body.code}`)
    }
    expect(refusals).toEqual([])
  })
})

describe('the owner reaches the same routes', () => {
  it('reads the member list', async () => {
    const members = await import('@/server/handlers/admin/members/route')
    const res = await members.GET(owner.request(`/api/admin/members?${query()}`))
    expect(res.status).toBe(200)
  })

  it('reads the workspace list', async () => {
    const workspaces = await import('@/server/handlers/admin/workspaces/route')
    const res = await workspaces.GET(owner.request('/api/admin/workspaces'))
    expect(res.status).toBe(200)
  })
})
