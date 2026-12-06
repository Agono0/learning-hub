/**
 * The two admin console reads ask for a seat and a capability, and nothing tested either (#3196 row 2).
 *
 * `GET /api/admin/settings` and `GET /api/admin/roles` took a `workspaceId` from the query and asked
 * for `requireWorkspaceMember` and then `settings.workspace` / `settings.roles` (#2917, #4880,
 * #4881). The only test that named these routes asserted the anonymous 401, so either line could be
 * deleted and every suite stayed green: a check with no test is a check that can be removed silently.
 *
 * Both refusals are driven with a real `mintRestrictedKey` credential, and the owner's own session is
 * the negative control, so a route that refuses everybody cannot pass by accident.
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
let otherKey: RestrictedKey

beforeAll(async () => {
  owner = await makeTestOwner()
  // `page:read` grants the content capabilities and none of the admin ones.
  readKey = mintRestrictedKey(owner, { scopes: ['page:read'] })
  // A second workspace, so the first key can be pointed at one it is not pinned to.
  otherKey = mintRestrictedKey(owner)
  settings = await import('../src/server/handlers/admin/settings/route')
  roles = await import('../src/server/handlers/admin/roles/route')
})

const code = async (res: Response): Promise<string | undefined> => {
  const body = (await res.json()) as { code?: string }
  return body.code
}

const keyGet = (h: Handler, path: string, workspaceId: string, key: RestrictedKey = readKey) =>
  h.GET(
    new Request(`http://localhost:3000${path}?workspaceId=${workspaceId}`, {
      headers: key.headers,
    }),
  )

const ownerGet = (h: Handler, path: string, workspaceId: string) =>
  h.GET(owner.request(`${path}?workspaceId=${workspaceId}`, { method: 'GET' }))

describe.each([
  {
    name: 'admin/settings',
    path: '/api/admin/settings',
    load: () => settings,
    capability: 'settings.workspace',
  },
  {
    name: 'admin/roles',
    path: '/api/admin/roles',
    load: () => roles,
    capability: 'settings.roles',
  },
])('GET $path', ({ path, load }) => {
  it('refuses a key pinned to another workspace', async () => {
    const res = await keyGet(load(), path, otherKey.workspaceId)
    expect(res.status).toBe(403)
    expect(await code(res)).toBe('wrong_workspace')
  })

  it('refuses a key that does not hold the capability, in its own workspace', async () => {
    const res = await keyGet(load(), path, readKey.workspaceId)
    expect(res.status).toBe(403)
    expect(await code(res)).toBe('capability_missing')
  })

  it('answers the owner’s session, so the refusals above are not a route that refuses everyone', async () => {
    const res = await ownerGet(load(), path, readKey.workspaceId)
    expect(res.status).toBe(200)
  })
})
