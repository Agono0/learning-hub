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
 * Both keys are minted for real, one per workspace, and sent as bearers. They used to be a single
 * constant with a mocked `authenticateKey` and a `pin` variable; #4814 moved `lib/auth.ts` onto
 * `@learning-hub/db/repos/owner-auth`, the package-index mock stopped intercepting, and all four
 * cases answered 401. Two keys in the database need no mock to move.
 *
 * Refs #3196 (row 2).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-admin-seat-')), 'api.db')

const WS = 'ws-seat'
const OTHER = 'ws-other'

const ORIGIN = 'http://localhost:3000'
const keyed = (key: RestrictedKey, path: string) =>
  new Request(new URL(path, ORIGIN), { headers: key.headers })

type Settings = typeof import('@/server/handlers/admin/settings/route')
type Roles = typeof import('@/server/handlers/admin/roles/route')

let settings: Settings
let roles: Roles
let owner: TestOwner
/** Pinned to OTHER: it names a workspace it does not hold. */
let otherKey: RestrictedKey
/** Pinned to WS: it names its own workspace. */
let seatKey: RestrictedKey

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
  otherKey = mintRestrictedKey(owner, { workspaceId: OTHER, label: 'pinned elsewhere' })
  seatKey = mintRestrictedKey(owner, { workspaceId: WS, label: 'pinned here' })
  settings = await import('@/server/handlers/admin/settings/route')
  roles = await import('@/server/handlers/admin/roles/route')
})

const ctx = { params: Promise.resolve({}) }

describe('a key pinned to another workspace', () => {
  it('cannot read the settings registry', async () => {
    const res = await settings.GET(keyed(otherKey, `/api/admin/settings?workspaceId=${WS}`), ctx)
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'wrong_workspace' })
  })

  it('cannot read the custom roles', async () => {
    const res = await roles.GET(keyed(otherKey, `/api/admin/roles?workspaceId=${WS}`), ctx)
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'wrong_workspace' })
  })
})

describe('a key pinned to the workspace it names', () => {
  it('reads the settings registry', async () => {
    const res = await settings.GET(keyed(seatKey, `/api/admin/settings?workspaceId=${WS}`), ctx)
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ registry: expect.anything() })
  })

  it('reads the custom roles', async () => {
    const res = await roles.GET(keyed(seatKey, `/api/admin/roles?workspaceId=${WS}`), ctx)
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ customRoles: expect.any(Array) })
  })
})
