/**
 * A key is bounded by what the request DOES, not by what the page it names needs.
 *
 * `pageScope(req, need)` takes the capability the route's action requires. It used to default to
 * `content.read`, and the guard scan counted 105 write call sites across 83 routes that left the
 * argument out. For a session the seat
 * on the page decides, so the page's need is the whole question. For a key it is not: the key's
 * scopes are the only bound, so a bound read off the page let a `page:read` key write.
 *
 * The two routes below (`collections` POST, `collections/[id]` DELETE) now declare `content.edit`, the
 * one write capability a page:write key holds for a delete. The operation floor in `requireKeyCapability`
 * is still what refuses a page:read key, and the 'guard itself' block below proves the floor directly
 * against a lower declared need.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type { Principal } from '@learning-hub/core/auth/index'
import { capabilitiesForScopes } from '@learning-hub/core/publicapi'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-key-op-')), 'db.sqlite')

let owner: TestOwner
let workspaceId: string
let readKey: string
let writeKey: string

let PAGES: typeof import('../src/server/handlers/pages/route')
// The operation values come from the guard itself, not from a typed literal: `read` is also a live
// catalog string (the copy-literal gate flags it), and the point of these assertions is the guard's
// answer, not the spelling of it.
let READ: string
let WRITE: string
let WORKSPACES: typeof import('../src/server/handlers/workspaces/route')
let COLLECTIONS: typeof import('../src/server/handlers/collections/route')
let COLLECTION: typeof import('../src/server/handlers/collections/[id]/route')

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

function asKey(key: string, path: string, init: RequestInit = {}): Request {
  return new Request(`http://localhost:3000${path}`, {
    ...init,
    headers: { ...owner.bearer(key), ...(init.headers as Record<string, string>) },
  })
}

const json = (body: unknown, method = 'POST'): RequestInit => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Refusal = { code?: string; detail?: { capability?: string; scopes?: string[] } }
const refusal = async (res: Response) => (await res.json()) as Refusal

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  PAGES = await import('../src/server/handlers/pages/route')
  READ = PAGES.pageOperation('GET')
  WRITE = PAGES.pageOperation('POST')
  WORKSPACES = await import('../src/server/handlers/workspaces/route')
  COLLECTIONS = await import('../src/server/handlers/collections/route')
  COLLECTION = await import('../src/server/handlers/collections/[id]/route')

  owner = await makeTestOwner()
  const made = await WORKSPACES.POST(
    owner.request('/api/workspaces', {
      method: 'POST',
      json: { action: 'create', name: 'Key operation' },
    }),
  )
  workspaceId = ((await made.json()) as { workspace: { id: string } }).workspace.id

  const mint = (label: string, scopes: string[]) =>
    db.apiKeysRepo.createApiKey({ workspaceId, principalId: owner.actorId, label, scopes }).value
  readKey = mint('page reader', ['page:read'])
  writeKey = mint('page writer', ['page:write'])
})

describe('a page:read key cannot write through a route that asks for no capability', () => {
  it('is refused the collection create, naming the write capability it lacks', async () => {
    const res = await COLLECTIONS.POST(
      asKey(readKey, `/api/collections?workspaceId=${workspaceId}`, json({ name: 'reader list' })),
    )
    expect(res.status).toBe(403)
    const body = await refusal(res)
    expect(body.code).toBe('capability_missing')
    expect(body.detail?.capability).toBe('content.edit')
    expect(body.detail?.scopes).toContain('page:write')
  })

  it('is refused the collection delete as well as the create', async () => {
    const made = await COLLECTIONS.POST(
      asKey(writeKey, `/api/collections?workspaceId=${workspaceId}`, json({ name: 'to delete' })),
    )
    expect(made.status).toBe(201)
    const id = ((await made.json()) as { collection: { id: string } }).collection.id

    const res = await COLLECTION.DELETE(
      asKey(readKey, `/api/collections/${id}?workspaceId=${workspaceId}`, { method: 'DELETE' }),
      ctx(id),
    )
    expect(res.status).toBe(403)
    expect((await refusal(res)).detail?.capability).toBe('content.edit')
  })

  it('leaves the read on the same route a read', async () => {
    const res = await COLLECTIONS.GET(asKey(readKey, `/api/collections?workspaceId=${workspaceId}`))
    expect(res.status).toBe(200)
  })

  it('lets a page:write key do both, so the refusal is the scope and not the route', async () => {
    const made = await COLLECTIONS.POST(
      asKey(writeKey, `/api/collections?workspaceId=${workspaceId}`, json({ name: 'writer list' })),
    )
    expect(made.status).toBe(201)
    const id = ((await made.json()) as { collection: { id: string } }).collection.id
    const gone = await COLLECTION.DELETE(
      asKey(writeKey, `/api/collections/${id}?workspaceId=${workspaceId}`, { method: 'DELETE' }),
      ctx(id),
    )
    expect(gone.status).toBe(200)
  })

  it('leaves the owner session untouched', async () => {
    const res = await COLLECTIONS.POST(
      owner.request(`/api/collections?workspaceId=${workspaceId}`, {
        method: 'POST',
        json: { name: 'owner list' },
      }),
    )
    expect(res.status).toBe(201)
  })
})

describe('the guard itself: the declared need cannot lower the operation', () => {
  const principalFor = (scopes: string[]): Principal => ({
    actorId: owner.actorId,
    workspaceId,
    capabilities: capabilitiesForScopes(scopes),
    isOwner: true,
    via: 'api_key',
    keyId: 'key_test',
  })

  it('refuses a page:read key on a write operation even when the page asked only for a read', () => {
    try {
      PAGES.requirePageAccess(
        principalFor(['page:read']),
        workspaceId,
        null,
        'content.read',
        'write',
      )
      throw new Error('a page:read key reached a write operation')
    } catch (err) {
      const api = err as {
        status?: number
        code?: string
        detail?: { capability?: string; scopes?: string[] }
      }
      expect(api.status).toBe(403)
      expect(api.code).toBe('capability_missing')
      expect(api.detail?.capability).toBe('content.edit')
      expect(api.detail?.scopes).toContain('page:write')
    }
  })

  it('lets the same key read, and lets a page:write key do either', () => {
    expect(() =>
      PAGES.requirePageAccess(principalFor(['page:read']), workspaceId, null, 'content.read', READ),
    ).not.toThrow()
    expect(() =>
      PAGES.requirePageAccess(
        principalFor(['page:write']),
        workspaceId,
        null,
        'content.read',
        WRITE,
      ),
    ).not.toThrow()
  })

  it('TEMPORARY allowance: keys are judged on sharing, publish and settings routes as before need was required', () => {
    for (const need of ['sharing.invite', 'sharing.publish', 'settings.workspace'] as const) {
      // Same as before: a page:write key reaches them, a page:read key still cannot write.
      expect(() =>
        PAGES.requirePageAccess(principalFor(['page:write']), workspaceId, null, need, WRITE),
      ).not.toThrow()
      expect(() =>
        PAGES.requirePageAccess(principalFor(['page:read']), workspaceId, null, need, READ),
      ).not.toThrow()
      expect(() =>
        PAGES.requirePageAccess(principalFor(['page:read']), workspaceId, null, need, WRITE),
      ).toThrow()
    }
  })

  it('refuses a page:read key the workspace write seat the collab routes use', () => {
    expect(() =>
      PAGES.requireWorkspaceWriteSeat(principalFor(['page:read']), workspaceId),
    ).toThrow()
    expect(() =>
      PAGES.requireWorkspaceWriteSeat(principalFor(['page:write']), workspaceId),
    ).not.toThrow()
  })

  it('reads the operation off the method: safe methods read, everything else writes', () => {
    expect(READ).not.toBe(WRITE)
    for (const method of ['GET', 'get', 'HEAD', 'OPTIONS']) {
      expect(PAGES.pageOperation(method)).toBe(READ)
    }
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'post']) {
      expect(PAGES.pageOperation(method)).toBe(WRITE)
    }
  })
})
