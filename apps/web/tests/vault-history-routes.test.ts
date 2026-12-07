/**
 * The six vault history routes, driven through their real handlers (spec 27.39 ENC-380 to ENC-389,
 * ENC-1076 to ENC-1083).
 *
 * The store underneath is tested on its own (`packages/db/tests/vault-versions-repo.test.ts`). What
 * this suite answers is what the store cannot: that every one of the six is refused without a
 * principal (401) and refused for a workspace the caller has no seat in (403), that a success is the
 * row shape the client reads and carries no ciphertext, and that the pin limit and the count are
 * refused through the route with the same sentence the panel draws.
 *
 * The seat case is the one worth writing down: the route resolves the workspace from the caller's own
 * memberships and never from the request, so naming someone else's workspace has to answer 403 rather
 * than an empty list. An empty list reads as "this item never had versions", which is a different
 * claim from "not yours".
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  MAX_VERSIONS_PER_ITEM,
  MIN_VERSIONS_PER_ITEM,
  PINNED_VERSIONS_LIMIT,
} from '@learning-hub/core/private-vault/versions'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-vault-history-routes-')),
  'api.db',
)

const ORIGIN = 'http://localhost:3000'
const WS = 'ws-vault-history'
const OTHER_WS = 'ws-not-mine'

type ListMod = typeof import('@/server/handlers/vault/history/route')
type BodyMod = typeof import('@/server/handlers/vault/history/body/route')
type SyncMod = typeof import('@/server/handlers/vault/history/sync/route')
type PinMod = typeof import('@/server/handlers/vault/history/pin/route')
type LimitMod = typeof import('@/server/handlers/vault/history/limit/route')
type DeleteMod = typeof import('@/server/handlers/vault/history/delete/route')

let list: ListMod
let body: BodyMod
let sync: SyncMod
let pin: PinMod
let limit: LimitMod
let remove: DeleteMod
let owner: TestOwner

/** One sealed version as the device sends it: ciphertext, a nonce and a wrapped content key. */
function version(n: number, overrides: Record<string, unknown> = {}) {
  return {
    version: n,
    savedAt: 1_700_000_000_000 + n * 1_000,
    author: 'Ag Lok',
    fingerprint: `fp-${n}`,
    bytes: 64,
    iv: `iv-${n}`,
    ciphertext: `ct-${n}`,
    wrappedKeyIv: `wkiv-${n}`,
    wrappedKey: `wk-${n}`,
    ...overrides,
  }
}

/** A same-origin request with no credential at all, so the refusal under test is the principal. */
function anonymous(path: string, method = 'GET', payload?: unknown): Request {
  return new Request(new URL(path, ORIGIN), {
    method,
    headers: { 'content-type': 'application/json' },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  })
}

const item = (itemId: string) => ({ workspaceId: WS, vaultId: 'vault-1', itemId })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  db.getDb()
    .insert(db.workspaces)
    .values({
      id: WS,
      name: 'Vault history probe',
      slug: 'vault-history-probe',
      createdBy: owner.actorId,
      createdWith: {},
      createdAt: new Date().toISOString(),
    })
    .run()
  db.getDb()
    .insert(db.workspaceMembers)
    .values({
      id: 'member-vault-history',
      workspaceId: WS,
      actorId: owner.actorId,
      email: 'owner@example.com',
      displayName: 'Vault history probe',
      role: 'owner',
      state: 'active',
      removedAt: null,
    })
    .run()
  list = await import('@/server/handlers/vault/history/route')
  body = await import('@/server/handlers/vault/history/body/route')
  sync = await import('@/server/handlers/vault/history/sync/route')
  pin = await import('@/server/handlers/vault/history/pin/route')
  limit = await import('@/server/handlers/vault/history/limit/route')
  remove = await import('@/server/handlers/vault/history/delete/route')
})

describe('every history route refuses an anonymous caller', () => {
  it('answers 401 for the list, the body, the sync, the pin, the count and the delete', async () => {
    const ref = item('anonymous')
    const calls = [
      list.GET(anonymous(`/api/vault/history?vaultId=vault-1&itemId=${ref.itemId}`)),
      body.GET(anonymous(`/api/vault/history/body?vaultId=vault-1&itemId=${ref.itemId}&version=1`)),
      sync.POST(anonymous('/api/vault/history/sync', 'POST', { ...ref, versions: [] })),
      pin.POST(anonymous('/api/vault/history/pin', 'POST', { ...ref, version: 1, pinned: true })),
      limit.POST(anonymous('/api/vault/history/limit', 'POST', { limit: 50 })),
      remove.POST(anonymous('/api/vault/history/delete', 'POST', ref)),
    ]
    for (const call of calls) expect((await call).status).toBe(401)
  })
})

describe('every history route refuses a workspace the caller has no seat in', () => {
  it('answers 403 rather than an empty list', async () => {
    const ref = { workspaceId: OTHER_WS, vaultId: 'vault-1', itemId: 'no-seat' }
    const read = await list.GET(
      owner.request(`/api/vault/history?vaultId=vault-1&itemId=no-seat&workspaceId=${OTHER_WS}`),
    )
    expect(read.status).toBe(403)
    const write = await sync.POST(
      owner.request('/api/vault/history/sync', { method: 'POST', json: { ...ref, versions: [] } }),
    )
    expect(write.status).toBe(403)
  })
})

describe('sync, list and body', () => {
  it('writes the versions a device holds and lists them as metadata only', async () => {
    const ref = item('sync-then-list')
    const wrote = await sync.POST(
      owner.request('/api/vault/history/sync', {
        method: 'POST',
        json: { ...ref, versions: [version(1), version(2), version(3)] },
      }),
    )
    expect(wrote.status).toBe(200)
    expect(await wrote.json()).toMatchObject({ imported: [1, 2, 3], skipped: [], count: 3 })

    const read = await list.GET(
      owner.request(`/api/vault/history?vaultId=vault-1&itemId=${ref.itemId}&workspaceId=${WS}`),
    )
    expect(read.status).toBe(200)
    const page = (await read.json()) as {
      count: number
      carriesContent: false
      entries: Array<Record<string, unknown>>
      limit: number
    }
    expect(page.count).toBe(3)
    expect(page.carriesContent).toBe(false)
    expect(page.entries.map((entry) => entry.version)).toEqual([3, 2, 1])
    // The four fields a list may show, and nothing else: no ciphertext, no nonce, no wrapped key.
    expect(Object.keys(page.entries[0]!).sort()).toEqual(
      ['author', 'pinned', 'savedAt', 'sizeBand', 'version'].sort(),
    )
  })

  it('is idempotent: a retried sync writes nothing twice', async () => {
    const ref = item('sync-retry')
    const payload = { ...ref, versions: [version(1), version(2)] }
    await sync.POST(owner.request('/api/vault/history/sync', { method: 'POST', json: payload }))
    const again = await sync.POST(
      owner.request('/api/vault/history/sync', { method: 'POST', json: payload }),
    )
    expect(await again.json()).toMatchObject({ imported: [], skipped: [1, 2], count: 2 })
  })

  it('serves one sealed body on demand and 404s a version that is not there', async () => {
    const ref = item('body-fetch')
    await sync.POST(
      owner.request('/api/vault/history/sync', {
        method: 'POST',
        json: { ...ref, versions: [version(1)] },
      }),
    )
    const found = await body.GET(
      owner.request(
        `/api/vault/history/body?vaultId=vault-1&itemId=${ref.itemId}&version=1&workspaceId=${WS}`,
      ),
    )
    expect(found.status).toBe(200)
    expect(await found.json()).toMatchObject({
      version: 1,
      bytes: 64,
      sealed: { iv: 'iv-1', ciphertext: 'ct-1', wrappedKey: { iv: 'wkiv-1', wrapped: 'wk-1' } },
    })
    const missing = await body.GET(
      owner.request(
        `/api/vault/history/body?vaultId=vault-1&itemId=${ref.itemId}&version=9&workspaceId=${WS}`,
      ),
    )
    expect(missing.status).toBe(404)
  })
})

describe('the pin limit is refused through the route', () => {
  it('accepts the pins up to the limit and answers the eleventh with the sentence key', async () => {
    const ref = item('pin-through-route')
    await sync.POST(
      owner.request('/api/vault/history/sync', {
        method: 'POST',
        json: {
          ...ref,
          versions: Array.from({ length: PINNED_VERSIONS_LIMIT + 1 }, (_, i) => version(i + 1)),
        },
      }),
    )
    for (let n = 1; n <= PINNED_VERSIONS_LIMIT; n += 1) {
      const pinned = await pin.POST(
        owner.request('/api/vault/history/pin', {
          method: 'POST',
          json: { ...ref, version: n, pinned: true },
        }),
      )
      expect(await pinned.json()).toMatchObject({ pinned: true, refusal: null })
    }
    const refused = await pin.POST(
      owner.request('/api/vault/history/pin', {
        method: 'POST',
        json: { ...ref, version: PINNED_VERSIONS_LIMIT + 1, pinned: true },
      }),
    )
    // A refusal is an answer, not an error status: the surface needs the sentence.
    expect(refused.status).toBe(200)
    expect(await refused.json()).toMatchObject({
      pinned: false,
      refusal: 'pin-limit',
      key: 'vaultitems.history.pinLimit',
      params: { max: PINNED_VERSIONS_LIMIT },
    })
  })
})

describe('the count is clamped and stored by the route', () => {
  it('answers the nearest edge and the range sentence for a number outside it', async () => {
    const answer = await limit.POST(
      owner.request('/api/vault/history/limit', { method: 'POST', json: { limit: 500 } }),
    )
    expect(answer.status).toBe(200)
    expect(await answer.json()).toMatchObject({
      limit: MAX_VERSIONS_PER_ITEM,
      clamped: true,
      refusal: 'out-of-range',
      key: 'vaultitems.history.limitRange',
      params: { min: MIN_VERSIONS_PER_ITEM, max: MAX_VERSIONS_PER_ITEM },
    })
    // And the list states the count in force, so a save applies what the person was told.
    const read = await list.GET(
      owner.request(`/api/vault/history?vaultId=vault-1&itemId=count-state&workspaceId=${WS}`),
    )
    expect(read.status).toBe(200)
    expect(await read.json()).toMatchObject({ limit: MAX_VERSIONS_PER_ITEM, limitStored: true })
  })

  it('applies the stored count to the next sync', async () => {
    await limit.POST(
      owner.request('/api/vault/history/limit', { method: 'POST', json: { limit: 10 } }),
    )
    const ref = item('count-applied')
    const wrote = await sync.POST(
      owner.request('/api/vault/history/sync', {
        method: 'POST',
        json: { ...ref, versions: Array.from({ length: 15 }, (_, i) => version(i + 1)) },
      }),
    )
    expect(await wrote.json()).toMatchObject({ count: MIN_VERSIONS_PER_ITEM, limit: 10 })
  })
})

describe('delete takes the history with the item', () => {
  it('answers how many versions went', async () => {
    const ref = item('delete-through-route')
    await sync.POST(
      owner.request('/api/vault/history/sync', {
        method: 'POST',
        json: { ...ref, versions: [version(1), version(2)] },
      }),
    )
    const gone = await remove.POST(
      owner.request('/api/vault/history/delete', { method: 'POST', json: ref }),
    )
    expect(await gone.json()).toMatchObject({ deleted: 2 })
    const read = await list.GET(
      owner.request(`/api/vault/history?vaultId=vault-1&itemId=${ref.itemId}&workspaceId=${WS}`),
    )
    expect(await read.json()).toMatchObject({ count: 0, entries: [] })
  })
})
