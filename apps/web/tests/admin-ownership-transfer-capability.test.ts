/**
 * Handing workspace ownership over asks for `members.invite`, and for the caller to be the owner (#4824).
 *
 * The route called `requirePrincipal(req)` and nothing else, so a key holding only `page:read` moved
 * ownership in one call: a key minted by the owner is an owner principal
 * (`packages/core/src/auth/principal.ts:223`), and `page:read` grants `content.read` and
 * `capture.read` only. `members.invite` is the capability the console's other member-writing
 * surfaces require, and no scope grants it, so member administration - including this - stays
 * owner-session-only.
 *
 * The second half is the check the route was missing regardless of credentials: `assertMemberClaim`
 * proves the caller has a member row, not that the row is the owner's. The handler now refuses a
 * caller whose row is not the workspace owner.
 *
 * The refusal is asserted against the rows, not only the status: after it the owner is still the
 * owner and the other member is unchanged.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ownership-transfer-')), 'test.db')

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
          scopes: ['page:read'],
          workspaceId: pin.workspaceId,
        }),
        actorOwnsOrBelongs: lookup.actorOwnsOrBelongs,
      }
    },
  }
})

const ORIGIN = 'http://localhost'
const SECOND_MEMBER = 'member-fixture-second'

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let route: typeof import('@/server/handlers/admin/ownership/transfer/route')
let workspaceId: string
let ownerMemberId: string

const asKey = (body: unknown) =>
  new Request(new URL('/api/admin/ownership/transfer', ORIGIN), {
    method: 'POST',
    headers: { ...restrictedBearerHeaders(ORIGIN), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

const memberRow = (id: string) =>
  store
    .getDb()
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((row) => row.id === id)

const transferBody = () => ({
  workspaceId,
  actorId: ownerMemberId,
  newOwnerId: SECOND_MEMBER,
  oldOwnerNewRole: 'admin',
})

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Transfer refusals',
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
  store
    .getDb()
    .insert(store.workspaceMembers)
    .values({
      id: SECOND_MEMBER,
      workspaceId,
      email: 'second@example.test',
      displayName: 'Second Member',
      role: 'admin',
      state: 'active',
      actorId: 'actor-fixture-second',
    })
    .run()
  route = await import('@/server/handlers/admin/ownership/transfer/route')
})

describe('a key without members.invite', () => {
  it('cannot hand ownership over, and neither member row moves', async () => {
    const res = await route.POST(asKey(transferBody()))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })

    expect(memberRow(ownerMemberId)?.role).toBe('owner')
    expect(memberRow(SECOND_MEMBER)?.role).toBe('admin')
  })
})

describe('the owner', () => {
  it('transfers ownership to the other member', async () => {
    const res = await route.POST(
      owner.request('/api/admin/ownership/transfer', { method: 'POST', json: transferBody() }),
    )
    expect(res.status).toBe(200)
    expect(memberRow(ownerMemberId)?.role).toBe('admin')
    expect(memberRow(SECOND_MEMBER)?.role).toBe('owner')
  })
})
