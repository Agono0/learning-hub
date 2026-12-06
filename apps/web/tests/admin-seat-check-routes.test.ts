/**
 * The two admin reads that name a workspace hand that id to a seat check, through the route.
 *
 * `admin/settings` GET and `admin/roles` GET both call `requireWorkspaceMember(principal,
 * workspaceId)` (#2917). The only test that named these routes asserted the anonymous 401, and the
 * seat helper itself was tested directly (`tests/auth-workspace-scope.test.ts`), so removing either
 * call from the route left every test in the repo green: a seat check with no test is a check that
 * can be deleted silently.
 *
 * A key is the principal that can show the line working. It carries a pin, so a key made for one
 * workspace and pointed at another is refused `wrong_workspace` by the route's own call; a key made
 * for the workspace it names reads it. Delete the `requireWorkspaceMember` line and the first case
 * answers 200, because nothing else in the handler compares the pin with the query.
 *
 * Refs #3196 (row 2).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { RESTRICTED_BEARER, restrictedBearerHeaders } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-admin-seat-')), 'api.db')

const WS = 'ws-seat'
const OTHER = 'ws-other'
/** The workspace the key is pinned to. Read at request time, so one file can show both answers. */
const pin = vi.hoisted(() => ({ value: 'ws-seat' }))

// The lookup is mocked where `apps/web/src/lib/auth.ts` imports it from. #4814 moved that import
// off the `@learning-hub/db` index and onto this deep module, so a mock on the index no longer
// reaches the resolver: the real key authentication ran and refused the test bearer as
// `key_refused`, which is why every case here answered 401 on main.
vi.mock('@learning-hub/db/repos/owner-auth', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db/repos/owner-auth')>()
  return {
    ...real,
    principalLookup: () => {
      const lookup = real.principalLookup()
      return {
        ...lookup,
        authenticateKey: (presented: string) =>
          presented === RESTRICTED_BEARER
            ? {
                ok: true as const,
                actorId: lookup.ownerActorId() ?? 'actor-test',
                workspaceId: pin.value,
                scopes: ['page:write'],
                keyId: 'key-seat',
              }
            : { ok: false as const, reason: 'unknown_key' as const },
      }
    },
  }
})

const ORIGIN = 'http://localhost:3000'
const keyed = (path: string) =>
  new Request(new URL(path, ORIGIN), { headers: restrictedBearerHeaders(ORIGIN) })

type Settings = typeof import('@/server/handlers/admin/settings/route')
type Roles = typeof import('@/server/handlers/admin/roles/route')

let settings: Settings
let roles: Roles
let owner: TestOwner

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  // Both workspaces exist, so the key's owner holds a seat in each and the key is not refused at
  // resolution (`principal_removed`): what is left to refuse it is the route's own pin check.
  for (const [id, name, slug] of [
    [WS, 'Seat probe', 'seat-probe'],
    [OTHER, 'Other probe', 'other-probe'],
  ]) {
    db.getDb()
      .insert(db.workspaces)
      .values({
        id,
        name,
        slug,
        createdBy: owner.actorId,
        createdWith: {},
        createdAt: new Date().toISOString(),
      })
      .run()
  }
  settings = await import('@/server/handlers/admin/settings/route')
  roles = await import('@/server/handlers/admin/roles/route')
})

const ctx = { params: Promise.resolve({}) }

describe('a key pinned to another workspace', () => {
  beforeAll(() => {
    pin.value = OTHER
  })

  it('cannot read the settings registry', async () => {
    const res = await settings.GET(keyed(`/api/admin/settings?workspaceId=${WS}`), ctx)
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'wrong_workspace' })
  })

  it('cannot read the custom roles', async () => {
    const res = await roles.GET(keyed(`/api/admin/roles?workspaceId=${WS}`), ctx)
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'wrong_workspace' })
  })
})

describe('a key pinned to the workspace it names', () => {
  beforeAll(() => {
    pin.value = WS
  })

  it('reads the settings registry', async () => {
    const res = await settings.GET(keyed(`/api/admin/settings?workspaceId=${WS}`), ctx)
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ registry: expect.anything() })
  })

  it('reads the custom roles', async () => {
    const res = await roles.GET(keyed(`/api/admin/roles?workspaceId=${WS}`), ctx)
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ customRoles: expect.any(Array) })
  })
})
