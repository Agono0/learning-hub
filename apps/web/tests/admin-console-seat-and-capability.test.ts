/**
 * The two admin console reads ask for a capability, and nothing else tested that line (#3196 row 2).
 *
 * `GET /api/admin/settings` and `GET /api/admin/roles` take a `workspaceId` from the query and ask
 * `requirePrincipal` for `settings.workspace` and `settings.roles`. The only test that named these
 * routes asserted the anonymous 401, so either line could be deleted and every suite in the repo
 * stayed green.
 *
 * What this file is for now: one case per route, a real `mintRestrictedKey` credential that names its
 * own workspace and holds no admin capability, refused with `capability_missing`. The key-pin refusal
 * is deliberately not here; it is at main in `admin-seat-check-routes.test.ts` (#4715) and is driven
 * there with real keys.
 *
 * The owner's session is the control, and it is the only one available. No scope in
 * `SCOPE_CAPABILITIES` (`packages/core/src/publicapi/scopes.ts`) grants `settings.workspace` or
 * `settings.roles`, so no key can hold either capability and none can be the principal that gets 200.
 * Without the owner's 200 a route that refused everybody would pass this file.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-admin-seat-')), 'r.db')

type Handler = { GET: (req: Request) => Promise<Response> }
let settings: Handler
let roles: Handler
let owner: TestOwner
let readKey: RestrictedKey

beforeAll(async () => {
  owner = await makeTestOwner()
  // `page:read` grants the content capabilities and none of the admin ones.
  readKey = mintRestrictedKey(owner, { scopes: ['page:read'] })
  settings = await import('../src/server/handlers/admin/settings/route')
  roles = await import('../src/server/handlers/admin/roles/route')
})

const code = async (res: Response): Promise<string | undefined> => {
  const body = (await res.json()) as { code?: string }
  return body.code
}

const keyGet = (h: Handler, path: string, workspaceId: string) =>
  h.GET(
    new Request(`http://localhost:3000${path}?workspaceId=${workspaceId}`, {
      headers: readKey.headers,
    }),
  )

const ownerGet = (h: Handler, path: string, workspaceId: string) =>
  h.GET(owner.request(`${path}?workspaceId=${workspaceId}`, { method: 'GET' }))

describe.each([
  { name: 'admin/settings', path: '/api/admin/settings', load: () => settings },
  { name: 'admin/roles', path: '/api/admin/roles', load: () => roles },
])('GET $path', ({ path, load }) => {
  it('refuses a key that does not hold the capability, in its own workspace', async () => {
    const res = await keyGet(load(), path, readKey.workspaceId)
    expect(res.status).toBe(403)
    expect(await code(res)).toBe('capability_missing')
  })

  it('answers the owner’s session, so the refusal above is not a route that refuses everyone', async () => {
    const res = await ownerGet(load(), path, readKey.workspaceId)
    expect(res.status).toBe(200)
  })
})
