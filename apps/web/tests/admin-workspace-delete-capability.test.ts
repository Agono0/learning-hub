/**
 * The workspace-delete route asks for `danger.delete-workspace` before it schedules anything, and
 * the same capability on its read.
 *
 * The route had no test at all (it appeared only in `tests/fixtures/undeclared-routes.json`), and
 * neither repo-wide sweep could see it: an anonymous caller is refused 401 before a capability is
 * consulted, and the owner's session holds `*`. So a change that dropped the `requirePrincipal`
 * line, or moved it below the write, left every test in the repo green.
 *
 * Driven, not asserted: the handlers run for real, the owner pairs through the real pairing code,
 * and the key case is the same request with a `Bearer` in place of the cookie, so what refuses it
 * is the credential and not the request.
 *
 * Refs #3196 (row 1).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ws-delete-cap-')), 'api.db')

const ORIGIN = 'http://localhost:3000'
const WS = 'ws-test'
const MEMBER = 'member-probe'
const WS_NAME = 'Probe workspace'

type Mod = typeof import('@/server/handlers/admin/workspace/delete/route')

let route: Mod
let owner: TestOwner
/** A real key for the owner, pinned to WS and holding `page:read`: no scope grants the danger one. */
let key: RestrictedKey

/** A bearer request: no cookie, so the session branch cannot answer for the key. */
const keyed = (path: string, method = 'GET', body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...key.headers, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  // The key speaks for the owner, so `assertMemberClaim` passes and the refusal under test is the
  // capability check rather than the actor claim in front of it.
  db.getDb()
    .insert(db.workspaces)
    .values({
      id: WS,
      name: WS_NAME,
      slug: 'probe-workspace',
      createdBy: owner.actorId,
      createdWith: {},
      createdAt: new Date().toISOString(),
    })
    .run()
  db.getDb()
    .insert(db.workspaceMembers)
    .values({
      id: MEMBER,
      workspaceId: WS,
      actorId: owner.actorId,
      email: 'owner@example.com',
      displayName: 'Workspace probe',
      role: 'owner',
      state: 'active',
      removedAt: null,
    })
    .run()
  // Minted after the workspace exists and after the owner is paired: the key's workspace must be
  // live (or `principalActive` refuses it as `principal_removed`) and its principal must be the
  // owner, so the refusal under test is the capability check and not the seat in front of it.
  key = mintRestrictedKey(owner, { scopes: ['page:read'], workspaceId: WS })
  route = await import('@/server/handlers/admin/workspace/delete/route')
})

const ctx = { params: Promise.resolve({}) }

describe('a key, which holds no scope that grants the danger capability', () => {
  it('cannot schedule a delete', async () => {
    const res = await route.POST(
      keyed(`/api/admin/workspace/delete?workspaceId=${WS}`, 'POST', {
        workspaceId: WS,
        actorId: MEMBER,
        typedName: WS_NAME,
      }),
      ctx,
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })

  it('cannot read what the danger zone shows', async () => {
    const res = await route.GET(keyed(`/api/admin/workspace/delete?workspaceId=${WS}`), ctx)
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
  })
})

describe("the owner's session, which holds every capability", () => {
  it('reads the danger zone', async () => {
    const res = await route.GET(owner.request(`/api/admin/workspace/delete?workspaceId=${WS}`), ctx)
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ workspace: { id: WS, name: WS_NAME } })
  })

  it('schedules the delete when the typed name matches', async () => {
    const res = await route.POST(
      owner.request(`/api/admin/workspace/delete?workspaceId=${WS}`, {
        method: 'POST',
        json: { workspaceId: WS, actorId: MEMBER, typedName: WS_NAME },
      }),
      ctx,
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({
      deletionId: expect.any(String),
      scheduledFor: expect.any(String),
    })
  })
})
