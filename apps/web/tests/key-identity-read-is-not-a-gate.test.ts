/**
 * A route that reads identity before it checks a capability must not refuse a correctly scoped key
 * at that identity read.
 *
 * `requirePrincipal` used to refuse a key at a call that named no capability (`key_route_ungated`,
 * from a36a136ab). `nav/pins` called it bare on the line above its own `content.read` check, and
 * `pages/[id]/apply-template` did the same above `content.edit`, so a `page:read` key that holds
 * exactly the capability those routes ask for was refused and never reached the check.
 *
 * That refusal now happens at the end of the request and only when no call named a capability, so
 * these three routes already behave. This is the test that would have caught the old shape, and it
 * holds the call sites to it from here on.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-identity-read-')), 'test.db')

type Ctx = {
  owner: TestOwner
  workspaceId: string
  readKey: RestrictedKey
  writeKey: RestrictedKey
}
let C: Ctx

beforeAll(async () => {
  const owner = await makeTestOwner()
  const db = await import('@learning-hub/db')
  // A page workspace, not the admin tenancy one. `nav/pins` and `pages/...` read `page_workspaces`,
  // whose id `createPageWorkspace` mints as a 26-character ULID via `newBlockId()`. Handing them a
  // `workspaces` row id (32 hex, from `newId()`) is a workspace id of the wrong kind, and the route
  // refuses it with 400 before any principal is read - which is what made this look like a bug in
  // the validator rather than in the test's choice of workspace.
  const workspaceId = db.createPageWorkspace('identity read', db.db).id
  C = {
    owner,
    workspaceId,
    readKey: mintRestrictedKey(owner, { scopes: ['page:read'], workspaceId, origin: 'http://localhost' }),
    writeKey: mintRestrictedKey(owner, { scopes: ['page:write'], workspaceId, origin: 'http://localhost' }),
  }
})

describe('a key holding the capability a route asks for reaches the route', () => {
  it('GET /api/nav/pins with page:read', async () => {
    const route = await import('@/server/handlers/nav/pins/route')
    const res = await route.GET(
      new Request(`http://localhost/api/nav/pins?workspaceId=${C.workspaceId}`, {
        headers: C.readKey.headers,
      }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toHaveProperty('pins')
  })

  it('DELETE /api/nav/pins with page:read', async () => {
    const route = await import('@/server/handlers/nav/pins/route')
    const res = await route.DELETE(
      new Request(`http://localhost/api/nav/pins?workspaceId=${C.workspaceId}`, {
        method: 'DELETE',
        headers: { ...C.readKey.headers, 'content-type': 'application/json' },
        body: JSON.stringify({ pageId: '01J00000000000000000000000' }),
      }),
    )
    expect(res.status).toBe(200)
  })

  it('POST /api/pages/[id]/apply-template is refused by its own gate, not by the identity read', async () => {
    const route = await import('@/server/handlers/pages/[id]/apply-template/route')
    const res = await route.POST(
      new Request(`http://localhost/api/pages/01J00000000000000000000000/apply-template`, {
        method: 'POST',
        headers: { ...C.readKey.headers, 'content-type': 'application/json' },
        body: JSON.stringify({ templateId: 't', mode: 'insert' }),
      }),
      { params: Promise.resolve({ id: '01J00000000000000000000000' }) },
    )
    const body = (await res.json()) as { code?: string }
    expect(body.code).not.toBe('key_route_ungated')
  })
})
