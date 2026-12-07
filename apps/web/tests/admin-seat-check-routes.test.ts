/**
 * The two admin reads that name a workspace refuse a key pinned to a different one.
 *
 * `admin/settings` GET and `admin/roles` GET both take `workspaceId` from the query (#2917). A key
 * carries a pin, and the pin is the whole of its reach: a key made for one workspace and pointed at
 * another is refused 403 `wrong_workspace`.
 *
 * What this file does not isolate, and used to claim it did: TWO guards refuse that request. The
 * query parser holds a key to its pin (`holdKeyToItsWorkspace` in `lib/api.ts`), and the route's own
 * `requireWorkspaceMember` checks the pin again before the seat lookup. Removing either one leaves
 * these two cases green, which was measured by mutating each in turn, so the suite pins down the
 * route's behaviour and not the line. The seat lookup inside `requireWorkspaceMember` cannot refuse
 * the install owner, who belongs to every workspace, and cannot refuse a key whose pin matches the
 * workspace it names, because the pin implies a seat there; that line is unproven here.
 *
 * The admitted half is gone. It asserted 200 for a key pinned to the workspace it names, and no
 * scope in `SCOPE_CAPABILITIES` (`packages/core/src/publicapi/scopes.ts`) grants `settings.workspace`
 * or `settings.roles`: a key can never read either route, so that assertion could never be green.
 * Both routes are owner-session surfaces. The capability refusal a key does get is #5278's case.
 *
 * The key is minted for real and sent as a bearer. It used to be a single constant with a mocked
 * `authenticateKey` and a `pin` variable; #4814 moved `lib/auth.ts` onto
 * `@learning-hub/db/repos/owner-auth`, the package-index mock stopped intercepting, and every case
 * answered 401.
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
