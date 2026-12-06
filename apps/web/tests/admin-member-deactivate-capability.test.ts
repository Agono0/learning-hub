/**
 * Deactivating and reactivating a member ask for `members.invite` (#4829).
 *
 * Both routes called `requirePrincipal(req, { workspaceId })`: a workspace check with no capability,
 * so a key holding only `page:read` could end another member's access or restore it, because a key
 * minted by the owner resolves to an owner principal (`packages/core/src/auth/principal.ts:223`).
 * No scope in `packages/core/src/publicapi/scopes.ts` grants `members.invite`
 * (`ADMIN_ONLY_RESOURCES` keeps `member` out of the catalog), so member administration stays
 * owner-session-only and no new capability name enters the system.
 *
 * Each refusal is asserted against the row, not only the status: after it the member is still in the
 * state they were in, with the deactivation timestamp unchanged. A refusal that happens after the
 * write is not a fix.
 *
 * The second and third members are direct `workspace_members` inserts with linked actor ids, and the
 * owner row is the shape `createWorkspace` writes (its own id, separate actor id). They are fixtures,
 * not product paths: the point is a person to deactivate and a person already deactivated.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-deactivate-')), 'test.db')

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
const SECOND_MEMBER = 'member-fixture-second'
const SUSPENDED_MEMBER = 'member-fixture-suspended'
const SUSPENDED_AT = '2026-11-01T09:00:00.000Z'

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let deactivate: (req: Request) => Promise<Response>
let reactivate: (req: Request) => Promise<Response>
let workspaceId: string

const asKey = (path: string, body: unknown) =>
  new Request(new URL(path, ORIGIN), {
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

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Deactivation refusals',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  pin.workspaceId = workspaceId
  store
    .getDb()
    .insert(store.workspaceMembers)
    .values([
      {
        id: SECOND_MEMBER,
        workspaceId,
        email: 'second@example.test',
        displayName: 'Second Member',
        role: 'member',
        state: 'active',
        actorId: 'actor-fixture-second',
      },
      {
        id: SUSPENDED_MEMBER,
        workspaceId,
        email: 'suspended@example.test',
        displayName: 'Suspended Member',
        role: 'member',
        state: 'suspended',
        actorId: 'actor-fixture-suspended',
        deactivatedAt: SUSPENDED_AT,
        deactivatedBy: 'member-fixture-actor',
        deactivationReason: 'on leave',
      },
    ])
    .run()
  deactivate = (await import('@/server/handlers/admin/members/deactivate/route')).POST
  reactivate = (await import('@/server/handlers/admin/members/reactivate/route')).POST
})

describe('a key without members.invite', () => {
  it('cannot deactivate a member, and the row keeps its state', async () => {
    expect(memberRow(SECOND_MEMBER)?.state).toBe('active')

    const res = await deactivate(
      asKey('/api/admin/members/deactivate', { workspaceId, memberId: SECOND_MEMBER }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })

    const after = memberRow(SECOND_MEMBER)
    expect(after?.state).toBe('active')
    expect(after?.deactivatedAt ?? null).toBeNull()
  })

  it('cannot reactivate a member, and the row keeps its suspension', async () => {
    const res = await reactivate(
      asKey('/api/admin/members/reactivate', { workspaceId, memberId: SUSPENDED_MEMBER }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })

    const after = memberRow(SUSPENDED_MEMBER)
    expect(after?.state).toBe('suspended')
    expect(after?.deactivatedAt).toBe(SUSPENDED_AT)
  })
})

describe('the owner, whose session holds every capability', () => {
  it('deactivates the member', async () => {
    const res = await deactivate(
      owner.request('/api/admin/members/deactivate', {
        method: 'POST',
        json: { workspaceId, memberId: SECOND_MEMBER, reason: 'leave' },
      }),
    )
    expect(res.status).toBe(200)
    const after = memberRow(SECOND_MEMBER)
    expect(after?.state).toBe('suspended')
    expect(after?.deactivatedAt ?? null).not.toBeNull()
  })
})
