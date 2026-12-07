/**
 * The custom-role surface asks the principal for `settings.roles` (#4880).
 *
 * GET was guarded by membership alone (`requireWorkspaceMember`), which a key minted by the owner
 * satisfies, and POST leaned on `createCustomRole`, whose `requireCapability` reads the caller's
 * member row and that row's ROLE. A key carries the owner's role whatever scopes it was issued with
 * (`packages/core/src/auth/principal.ts:223`), so both answered for a key holding only `page:read`:
 * it read the role catalogue and created a custom role.
 *
 * The gate now asks the principal, whose capabilities are the key's scopes intersected with the
 * owner's. The membership and member-row checks stay where they were.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-roles-')), 'test.db')

const ORIGIN = 'http://localhost'

/** A real key carrying only the scope these cases refuse. No mock: the lookup runs. */
let key: RestrictedKey

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let route: typeof import('@/server/handlers/admin/roles/route')
let workspaceId: string
let ownerMemberId: string

const asKey = (path: string, method = 'GET', body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...key.headers, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const newRole = () => ({
  workspaceId,
  actorId: ownerMemberId,
  name: 'probe role',
  baseRole: 'viewer',
  capabilities: ['content.read'],
})

const refusal = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  workspaceId = store.createWorkspace({
    name: 'Role refusals',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  ownerMemberId = store
    .getDb()
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((row) => row.workspaceId === workspaceId)!.id
  key = mintRestrictedKey(owner, { scopes: ['page:read'], workspaceId, origin: ORIGIN })
  route = await import('@/server/handlers/admin/roles/route')
})

describe('a key without settings.roles', () => {
  it('cannot read the role catalogue', async () => {
    await refusal(await route.GET(asKey(`/api/admin/roles?workspaceId=${workspaceId}`)))
  })

  it('cannot create a custom role', async () => {
    await refusal(await route.POST(asKey('/api/admin/roles', 'POST', newRole())))
  })
})

describe('the owner, whose session holds every capability', () => {
  it('reads the catalogue and creates a role', async () => {
    const read = await route.GET(
      owner.request(`/api/admin/roles?workspaceId=${workspaceId}`, { method: 'GET' }),
    )
    expect(read.status).toBe(200)
    const created = await route.POST(
      owner.request('/api/admin/roles', { method: 'POST', json: newRole() }),
    )
    expect(created.status).toBe(201)
  })
})
