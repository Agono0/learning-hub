/**
 * Removing a member asks for `members.invite` (#4813).
 *
 * The route called `requirePrincipal(req)` and nothing else, so a key holding only `page:read`
 * removed a member: a key minted by the owner is an owner principal
 * (`packages/core/src/auth/principal.ts:223`), and the route's only checks were the caller's own
 * member row and the rule against removing yourself. No scope in
 * `packages/core/src/publicapi/scopes.ts` grants `members.invite` (`ADMIN_ONLY_RESOURCES` keeps
 * `member` out of the catalog), so the console's member-writing surfaces are owner-session-only;
 * this route now asks for the same capability as the invite surfaces, so member administration is
 * consistent and no new capability name enters the system.
 *
 * The refusal is asserted against the row, not only the status: after it the member is still
 * `active` with no removal timestamp. A refusal that happens after the write is not a fix.
 *
 * The second member is a direct `workspace_members` insert with a linked actor id. It is a fixture,
 * not a path the product offers: the point is a second person in the workspace for the removal to
 * aim at, and driving an invite plus an acceptance would add a mail and a token path to a test
 * about a capability.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-remove-')), 'test.db')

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
let route: typeof import('@/server/handlers/admin/members/remove/route')
let workspaceId: string

const asKey = (body: unknown) =>
  new Request(new URL('/api/admin/members/remove', ORIGIN), {
    method: 'POST',
    headers: { ...restrictedBearerHeaders(ORIGIN), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

const secondMemberRow = () =>
  store
    .getDb()
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((row) => row.id === SECOND_MEMBER)

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Remove refusals',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  pin.workspaceId = workspaceId
  store
    .getDb()
    .insert(store.workspaceMembers)
    .values({
      id: SECOND_MEMBER,
      workspaceId,
      email: 'second@example.test',
      displayName: 'Second Member',
      role: 'member',
      state: 'active',
      actorId: 'actor-fixture-second',
    })
    .run()
  route = await import('@/server/handlers/admin/members/remove/route')
})

describe('a key without members.invite', () => {
  it('cannot remove a member, and the member row is untouched', async () => {
    const before = secondMemberRow()
    expect(before?.state).toBe('active')

    const res = await route.POST(asKey({ workspaceId, memberId: SECOND_MEMBER, branch: 'archive' }))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })

    const after = secondMemberRow()
    expect(after?.state).toBe('active')
    expect(after?.removedAt ?? null).toBeNull()
  })
})

describe('the owner, whose session holds every capability', () => {
  it('removes the member', async () => {
    const res = await route.POST(
      owner.request('/api/admin/members/remove', {
        method: 'POST',
        json: { workspaceId, memberId: SECOND_MEMBER, branch: 'archive' },
      }),
    )
    expect(res.status).toBe(200)
    const after = secondMemberRow()
    expect(after?.state).toBe('deleted')
    expect(after?.removedAt ?? null).not.toBeNull()
  })
})
