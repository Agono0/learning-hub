/**
 * The member roster download asks for `members.read` (#4872).
 *
 * The handler called `requirePrincipal(req)` and then `assertMemberClaim`, and left the scope of the
 * answer to the repo: owner and admin get everyone, anyone else gets only their own row. A key
 * holding only `page:read` resolves to an owner principal (`packages/core/src/auth/principal.ts:223`),
 * so the repo read the owner's role and handed back the whole roster.
 *
 * No scope in `packages/core/src/publicapi/scopes.ts` maps to `members.read`, so the export stays
 * owner-session-only. The repo's role rule is untouched: it still decides how much of the roster a
 * caller who holds the capability sees.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-members-export-')), 'test.db')

// The key is real: #4861 replaced the `principalLookup` mock seam with a minted API key, because a
// mocked lookup proves only that the mock was reached. `mintRestrictedKey` writes a key row with the
// scopes named here, and the real `authenticateKey`, `resolvePrincipal` and `hasCapability` run.

const ORIGIN = 'http://localhost'

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let key: RestrictedKey
let route: typeof import('@/server/handlers/admin/members-export/route')
let workspaceId: string
let ownerMemberId: string

const asKey = (path: string) =>
  new Request(new URL(path, ORIGIN), { method: 'GET', headers: key.headers })

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Roster refusals',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  // `page:read` grants content capabilities and no members one, which is the refusal this asserts.
  key = mintRestrictedKey(owner, { scopes: ['page:read'], workspaceId, origin: ORIGIN })
  ownerMemberId = store
    .getDb()
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((row) => row.workspaceId === workspaceId)!.id
  route = await import('@/server/handlers/admin/members-export/route')
})

describe('a key without members.read', () => {
  it('cannot download the roster', async () => {
    const res = await route.GET(
      asKey(`/api/admin/members-export?workspaceId=${workspaceId}&actorId=${ownerMemberId}`),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })
})

describe('the owner, whose session holds every capability', () => {
  it('downloads the roster', async () => {
    const res = await route.GET(
      owner.request(
        `/api/admin/members-export?workspaceId=${workspaceId}&actorId=${ownerMemberId}`,
        { method: 'GET' },
      ),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('x-row-count')).toBeTruthy()
  })
})
