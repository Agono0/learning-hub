/**
 * /api/chunks and /api/resurface against an isolated database: the real handlers, the real
 * `requirePrincipal`, and two `SurfaceSync` engines standing in for two devices.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { SurfaceSync } from '@/lib/surface-sync'
import { HubApiError } from '@/lib/transport'
import {
  EMPTY_CHUNK_PLAN,
  parseChunkPlan,
  reconcileChunkPlan,
  type ChunkPlanState,
} from '@learning-hub/core/study-sync/chunks-state'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-study-state-api-')), 'api.db')

let chunksH: typeof import('@/server/handlers/chunks/route')
let resurfaceH: typeof import('@/server/handlers/resurface/route')
let owner: TestOwner

beforeAll(async () => {
  chunksH = await import('@/server/handlers/chunks/route')
  resurfaceH = await import('@/server/handlers/resurface/route')
  owner = await makeTestOwner()
})

const put = (path: string, json: unknown) => owner.request(path, { method: 'PUT', json })

async function asClient<R>(res: Response): Promise<R> {
  const body = (await res.json()) as { error?: string; detail?: unknown; code?: string }
  if (!res.ok) throw new HubApiError(res.status, body.error ?? 'error', body.detail, body.code)
  return body as R
}

function memory() {
  const m = new Map<string, string>()
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  }
}

function device(store = memory(), online = { up: true }) {
  const sync = new SurfaceSync<ChunkPlanState>({
    path: '/api/chunks',
    cacheKey: 'lh.chunks.cache.v2',
    legacyKey: 'lh.chunks.reader.v1',
    empty: { ...EMPTY_CHUNK_PLAN } as ChunkPlanState,
    parse: parseChunkPlan,
    reconcile: reconcileChunkPlan,
    storage: store,
    debounceMs: 0,
    get: async <R>() => {
      if (!online.up) throw new TypeError('offline')
      return asClient<R>(await chunksH.GET(owner.request('/api/chunks')))
    },
    put: async <R>(_p: string, body: unknown) => {
      if (!online.up) throw new TypeError('offline')
      return asClient<R>(await chunksH.PUT(put('/api/chunks', body)))
    },
  })
  return { sync, store, online }
}

describe('/api/chunks', () => {
  it('refuses a caller with no session', async () => {
    const res = await chunksH.GET(new Request('http://localhost/api/chunks'))
    expect(res.status).toBe(401)
    const res2 = await resurfaceH.GET(new Request('http://localhost/api/resurface'))
    expect(res2.status).toBe(401)
  })

  it('reads empty, saves, reads back, and refuses a stale write with the stored record', async () => {
    const first = await (await chunksH.GET(owner.request('/api/chunks'))).json()
    expect(first).toMatchObject({ learnerId: owner.actorId, state: null, revision: 0 })

    const saved = await (
      await chunksH.PUT(put('/api/chunks', { baseRevision: 0, state: { title: 'Atlas' } }))
    ).json()
    expect(saved.revision).toBe(1)
    expect(saved.state.title).toBe('Atlas')

    const stale = await chunksH.PUT(
      put('/api/chunks', { baseRevision: 0, state: { title: 'Other' } }),
    )
    expect(stale.status).toBe(409)
    const body = await stale.json()
    expect(body.code).toBe('revision_conflict')
    expect(body.detail.revision).toBe(1)
    expect(body.detail.state.title).toBe('Atlas')
  })

  it('rejects a body that is not a plan', async () => {
    const res = await chunksH.PUT(put('/api/chunks', { baseRevision: 1, state: 'nope' }))
    expect(res.status).toBe(400)
    expect((await res.json()).code).toBe('invalid_state')
    const res2 = await chunksH.PUT(put('/api/chunks', { state: {} }))
    expect(res2.status).toBe(400)
  })
})

describe('/api/resurface', () => {
  it('round-trips the owner record', async () => {
    const get = await (await resurfaceH.GET(owner.request('/api/resurface'))).json()
    expect(get.learnerId).toBe(owner.actorId)
    const res = await resurfaceH.PUT(
      put('/api/resurface', { baseRevision: get.revision, state: {} }),
    )
    expect(res.status).toBe(200)
    const again = await (await resurfaceH.GET(owner.request('/api/resurface'))).json()
    expect(again.revision).toBe(get.revision + 1)
  })
})

describe('one plan on two devices', () => {
  it('a plan written on one device appears on a fresh one, and survives a cleared browser', async () => {
    const a = device()
    await a.sync.start()
    a.sync.update({ title: 'Two devices', page: 7 })
    await a.sync.flush()
    expect(a.sync.getSnapshot().status.kind).toBe('synced')

    const b = device()
    await b.sync.start()
    expect(b.sync.getSnapshot().state).toMatchObject({ title: 'Two devices', page: 7 })

    const cleared = device(memory())
    await cleared.sync.start()
    expect(cleared.sync.getSnapshot().state.title).toBe('Two devices')
  })

  it('offline edits stay unsaved, say so, and land when the connection returns', async () => {
    const a = device()
    await a.sync.start()
    a.online.up = false
    a.sync.update({ title: 'Written offline' })
    await a.sync.flush()
    expect(a.sync.getSnapshot().status).toMatchObject({ kind: 'offline', unsaved: true })

    const other = device()
    await other.sync.start()
    expect(other.sync.getSnapshot().state.title).not.toBe('Written offline')

    a.online.up = true
    await a.sync.flush()
    expect(a.sync.getSnapshot().status.kind).toBe('synced')
    await other.sync.refresh()
    expect(other.sync.getSnapshot().state.title).toBe('Written offline')
  })

  it('concurrent edits on two devices merge instead of one overwriting the other', async () => {
    const a = device()
    const b = device()
    await a.sync.start()
    await b.sync.start()
    a.sync.update({ title: 'From A' })
    b.sync.update({ highlights: [{ id: 'h-b', page: 3, text: 'Marked on B' }] })
    await a.sync.flush()
    await b.sync.flush()
    await a.sync.refresh()
    const s = a.sync.getSnapshot().state
    expect(s.title).toBe('From A')
    expect(s.highlights.map((h) => h.id)).toContain('h-b')
    expect(a.sync.getSnapshot().status.kind).toBe('synced')
    await b.sync.refresh()
    expect(b.sync.getSnapshot().state.title).toBe('From A')
    expect(b.sync.getSnapshot().state.highlights.map((h) => h.id)).toContain('h-b')
  })

  it('imports the pre-server localStorage plan once and removes the legacy key', async () => {
    const store = memory()
    store.setItem('lh.chunks.reader.v1', JSON.stringify({ title: 'Legacy plan' }))
    const d = device(store)
    await d.sync.start()
    await d.sync.flush()
    expect(store.getItem('lh.chunks.reader.v1')).toBeNull()
    const fresh = device()
    await fresh.sync.start()
    expect(['Legacy plan', 'From A', 'Written offline', 'Two devices']).toContain(
      fresh.sync.getSnapshot().state.title,
    )
  })
})

describe('a member studies on their own record', () => {
  const MEMBER = 'actor-study-member-1'
  let cookie = ''
  const memberReq = (path: string, init: { method?: string; json?: unknown } = {}) =>
    new Request(`http://localhost${path}`, {
      method: init.method ?? 'GET',
      headers: {
        cookie: `lh_session=${encodeURIComponent(cookie)}`,
        host: 'localhost',
        'sec-fetch-site': 'same-origin',
        ...(init.json === undefined ? {} : { 'content-type': 'application/json' }),
      },
      body: init.json === undefined ? undefined : JSON.stringify(init.json),
    })

  beforeAll(async () => {
    const ws = await import('@/server/handlers/workspaces/route')
    const created = await (
      await ws.POST(
        owner.request('/api/workspaces', {
          method: 'POST',
          json: { action: 'create', name: 'Study' },
        }),
      )
    ).json()
    const workspaceId = created.workspace.id as string
    addPageWorkspaceMember({ workspaceId, principalId: MEMBER, role: 'viewer' })
    cookie = issueMemberSession({ workspaceId, principalId: MEMBER }).token
  })

  it("reads and writes their own plan, and never sees the owner's", async () => {
    const empty = await (await chunksH.GET(memberReq('/api/chunks'))).json()
    expect(empty).toMatchObject({ learnerId: MEMBER, state: null, revision: 0 })
    const saved = await chunksH.PUT(
      memberReq('/api/chunks', {
        method: 'PUT',
        json: { baseRevision: 0, state: { title: 'Member plan' } },
      }),
    )
    expect(saved.status).toBe(200)
    const mine = await (await chunksH.GET(memberReq('/api/chunks'))).json()
    expect(mine.state.title).toBe('Member plan')
    const theirs = await (await chunksH.GET(owner.request('/api/chunks'))).json()
    expect(theirs.learnerId).toBe(owner.actorId)
    expect(theirs.state?.title).not.toBe('Member plan')
    const res = await (await resurfaceH.GET(memberReq('/api/resurface'))).json()
    expect(res.learnerId).toBe(MEMBER)
  })

  it('a body naming another learner changes nothing: the record is keyed by the session', async () => {
    const res = await chunksH.PUT(
      memberReq('/api/chunks', {
        method: 'PUT',
        json: {
          baseRevision: 1,
          learnerId: owner.actorId,
          actorId: owner.actorId,
          state: { title: 'Still mine' },
        },
      }),
    )
    expect(res.status).toBe(200)
    const theirs = await (await chunksH.GET(owner.request('/api/chunks'))).json()
    expect(theirs.state?.title).not.toBe('Still mine')
  })
})
