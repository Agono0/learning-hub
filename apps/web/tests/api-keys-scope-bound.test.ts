/**
 * An API key's scopes bound what the key can do (PAPI-003; D3).
 *
 * The hole this closes: `requirePrincipal` accepted a key, and the routes then asked the key's
 * OWNER's role what the owner could do. The owner holds every capability, so a key minted with one
 * narrow scope reached everything its owner could, and nothing anywhere read the key's scopes.
 *
 * Two enforcement points are exercised here: the deck routes, which a key can reach today, with
 * three keys (an unrelated scope, the read scope, the write scope) and the owner's own session; and
 * the page gate, which bounds a key the same way on the routes that ask for `content.read`,
 * `content.edit` and `content.delete`. A key still cannot reach the routes that mint or change keys.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type { Principal } from '@learning-hub/core/auth/index'
import { capabilitiesForScopes } from '@learning-hub/core/publicapi'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-keybound-')), 'k.db')

let owner: TestOwner
let workspaceId: string
/** A real scope that grants nothing on content, so this key holds no content capability. */
let otherKey: string
let readKey: string
let writeKey: string

let requirePageAccess: (typeof import('../src/server/handlers/pages/route'))['requirePageAccess']
let DECKS: typeof import('../src/server/handlers/decks/route')
let KEYS: typeof import('../src/server/handlers/api-keys/route')
let KEY: typeof import('../src/server/handlers/api-keys/[id]/route')

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

/** A request carrying one key. */
function asKey(key: string, path: string, init: RequestInit = {}): Request {
  return new Request(`http://localhost:3000${path}`, {
    ...init,
    headers: { ...owner.bearer(key), ...(init.headers as Record<string, string>) },
  })
}

const json = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

const patchBody = (body: unknown): RequestInit => ({ ...json(body), method: 'PATCH' })

type Refusal = { code?: string; detail?: { capability?: string; scopes?: string[] } }
const refusal = async (res: Response) => (await res.json()) as Refusal

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  requirePageAccess = (await import('../src/server/handlers/pages/route')).requirePageAccess
  DECKS = await import('../src/server/handlers/decks/route')
  KEYS = await import('../src/server/handlers/api-keys/route')
  KEY = await import('../src/server/handlers/api-keys/[id]/route')

  owner = await makeTestOwner()
  workspaceId = db.createWorkspace({
    name: 'Bound',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId

  const mint = (label: string, scopes: string[]) =>
    db.apiKeysRepo.createApiKey({ workspaceId, principalId: owner.actorId, label, scopes }).value
  otherKey = mint('automations only', ['automation:read'])
  readKey = mint('deck reader', ['deck:read'])
  writeKey = mint('deck writer', ['deck:write'])
})

describe('a key is bounded by its scopes on a read route', () => {
  it('lets the read key list decks', async () => {
    expect((await DECKS.GET(asKey(readKey, '/api/decks'))).status).toBe(200)
  })

  it('refuses a key whose scope has nothing to do with decks', async () => {
    const res = await DECKS.GET(asKey(otherKey, '/api/decks'))
    expect(res.status).toBe(403)
    expect((await refusal(res)).code).toBe('capability_missing')
  })

  it('leaves the owner session passing', async () => {
    expect((await DECKS.GET(owner.request('/api/decks'))).status).toBe(200)
  })
})

describe('a key is bounded by its scopes on a write route', () => {
  it('refuses the read key on the create, with the named code', async () => {
    const res = await DECKS.POST(
      asKey(readKey, '/api/decks', json({ name: `refused-${Date.now()}` })),
    )
    expect(res.status).toBe(403)
    expect((await refusal(res)).code).toBe('capability_missing')
  })

  it('lets the write key create', async () => {
    const res = await DECKS.POST(
      asKey(writeKey, '/api/decks', json({ name: `allowed-${Date.now()}` })),
    )
    expect(res.status).toBe(201)
  })

  it('leaves the owner session passing', async () => {
    const res = await DECKS.POST(owner.request('/api/decks', json({ name: `owner-${Date.now()}` })))
    expect(res.status).toBe(201)
  })
})

describe('the page gate bounds a key by its scopes, not by its owner role', () => {
  // A page id of null is the collection case (`/api/pages`), which is the same function without a
  // page to resolve, so the seat it consults is the workspace role the owner holds. The gate itself
  // runs before any of that, so the refusal below is the scope check and nothing else.
  const principalFor = (scopes: string[]): Principal => ({
    actorId: owner.actorId,
    workspaceId,
    capabilities: capabilitiesForScopes(scopes),
    isOwner: true,
    via: 'api_key',
    keyId: 'key_test',
  })

  it('refuses a page:read key on the write need, naming the capability and the scopes that pass', () => {
    try {
      requirePageAccess(principalFor(['page:read']), workspaceId, null, 'content.edit')
      throw new Error('a page:read key reached a write')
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

  it('lets a page:write key through the write need and a page:read key through the read need', () => {
    expect(() =>
      requirePageAccess(principalFor(['page:write']), workspaceId, null, 'content.edit'),
    ).not.toThrow()
    expect(() =>
      requirePageAccess(principalFor(['page:read']), workspaceId, null, 'content.read'),
    ).not.toThrow()
  })

  it('leaves an owner session alone', () => {
    const session: Principal = {
      actorId: owner.actorId,
      workspaceId: null,
      capabilities: ['*'],
      isOwner: true,
      via: 'session',
    }
    expect(() => requirePageAccess(session, workspaceId, null, 'content.delete')).not.toThrow()
  })
})

describe('a key cannot manage keys', () => {
  it('refuses the list, the mint, the narrow and the revoke', async () => {
    const list = await KEYS.GET(asKey(writeKey, `/api/api-keys?workspaceId=${workspaceId}`))
    expect(list.status).toBe(403)
    expect((await refusal(list)).code).toBe('session_required')

    const mint = await KEYS.POST(
      asKey(
        writeKey,
        '/api/api-keys',
        json({ workspaceId, label: 'wider', scopes: ['page:write'] }),
      ),
    )
    expect(mint.status).toBe(403)
    expect((await refusal(mint)).code).toBe('session_required')

    const narrow = await KEY.PATCH(
      asKey(
        writeKey,
        `/api/api-keys/any?workspaceId=${workspaceId}`,
        patchBody({ workspaceId, scopes: ['page:read'] }),
      ),
      ctx('any'),
    )
    expect(narrow.status).toBe(403)
    expect((await refusal(narrow)).code).toBe('session_required')

    const revoke = await KEY.DELETE(
      asKey(writeKey, `/api/api-keys/any?workspaceId=${workspaceId}`, { method: 'DELETE' }),
      ctx('any'),
    )
    expect(revoke.status).toBe(403)
    expect((await refusal(revoke)).code).toBe('session_required')
  })

  it('still lets the owner session mint a key', async () => {
    const res = await KEYS.POST(
      owner.request(
        '/api/api-keys',
        json({ workspaceId, label: 'from a session', scopes: ['page:read'] }),
      ),
    )
    expect(res.status).toBe(201)
  })
})
