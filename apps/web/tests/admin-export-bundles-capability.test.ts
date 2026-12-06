/**
 * The export-bundles surface asks for `audit.read` (#4870).
 *
 * Every method called `requirePrincipal(req)` and `requirePrincipal(req, { workspaceId })` - a
 * workspace check, not a capability - so a key holding only `page:read` created, listed, pinned and
 * downloaded a full-workspace bundle: a key minted by the owner resolves to an owner principal
 * (`packages/core/src/auth/principal.ts:223`), and the repo's owner-role check passed with it. A
 * bundle carries the audit log, which is why the route is owner-only in the first place.
 *
 * No scope in `packages/core/src/publicapi/scopes.ts` grants `audit.read`, so this keeps the surface
 * owner-session-only; the repo's owner-role check stays, because a capability says what the caller
 * may do and the role check says whose bundles these are.
 *
 * The refusals are asserted against the bundle table, not only the status: after them the workspace
 * still has no bundle rows.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-export-bundles-')), 'test.db')

const pin = vi.hoisted(() => ({ workspaceId: 'ws-test' }))

// The specifier is the deep module, not the package index: `apps/web/src/lib/auth.ts` imports
// `principalLookup` from `@learning-hub/db/repos/owner-auth` since 5e81df2a2, so a mock of the index
// intercepts nothing and the real lookup answers 401 `unknown_key` for the test bearer.
vi.mock('@learning-hub/db/repos/owner-auth', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db/repos/owner-auth')>()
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
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let list: typeof import('@/server/handlers/admin/export-bundles/route')
let one: typeof import('@/server/handlers/admin/export-bundles/[id]/route')
let download: typeof import('@/server/handlers/admin/export-bundles/[id]/download/route')
let workspaceId: string
let ownerMemberId: string

const asKey = (path: string, method: string, body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...restrictedBearerHeaders(ORIGIN), 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const bundleCount = () =>
  store
    .getDb()
    .select()
    .from(store.exportBundles)
    .all()
    .filter((row) => row.workspaceId === workspaceId).length

const refusal = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Bundle refusals',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  pin.workspaceId = workspaceId
  ownerMemberId = store
    .getDb()
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((row) => row.workspaceId === workspaceId)!.id
  list = await import('@/server/handlers/admin/export-bundles/route')
  one = await import('@/server/handlers/admin/export-bundles/[id]/route')
  download = await import('@/server/handlers/admin/export-bundles/[id]/download/route')
})

describe('a key without audit.read', () => {
  it('cannot make a bundle, and the workspace gains none', async () => {
    await refusal(
      await list.POST(
        asKey('/api/admin/export-bundles', 'POST', { workspaceId, actorId: ownerMemberId }),
      ),
    )
    expect(bundleCount()).toBe(0)
  })

  it('cannot list bundles', async () => {
    await refusal(
      await list.GET(
        asKey(
          `/api/admin/export-bundles?workspaceId=${workspaceId}&actorId=${ownerMemberId}`,
          'GET',
        ),
      ),
    )
  })

  it('cannot pin a bundle', async () => {
    await refusal(
      await one.PATCH(
        asKey('/api/admin/export-bundles/bundle-fixture', 'PATCH', {
          workspaceId,
          actorId: ownerMemberId,
          pinned: true,
        }),
        ctx('bundle-fixture'),
      ),
    )
  })

  it('cannot download a bundle', async () => {
    await refusal(
      await download.GET(
        asKey(
          `/api/admin/export-bundles/bundle-fixture/download?workspaceId=${workspaceId}&actorId=${ownerMemberId}`,
          'GET',
        ),
        ctx('bundle-fixture'),
      ),
    )
  })
})

describe('the owner, whose session holds every capability', () => {
  it('makes a bundle', async () => {
    const res = await list.POST(
      owner.request('/api/admin/export-bundles', {
        method: 'POST',
        json: { workspaceId, actorId: ownerMemberId },
      }),
    )
    expect(res.status).toBe(201)
    expect(bundleCount()).toBe(1)
  })
})
