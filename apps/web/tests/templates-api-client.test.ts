/**
 * VTB-450: the studio's device-store client — one-time upload of local drafts, releases and
 * installs, and the fallback signal when the routes are unreachable.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parseTemplateDocument } from '@learning-hub/core/template-doc'
import { installFromRelease } from '@learning-hub/core/template-package'
import {
  fetchServerDrafts,
  saveServerDraft,
  syncTemplateStoreFromServer,
  TEMPLATE_STORE_MIGRATED_KEY,
} from '../src/lib/templates-api'

const id = (c: string) => c.repeat(21)
const R = id('r')
const A = id('a')
const doc = (tid: string, text: string) => {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: tid,
    title: `T-${tid}`,
    pages: [{ id: 'p', title: 'P', root: R }],
    nodes: {
      [R]: { id: R, kind: 'stack', children: [A] },
      [A]: { id: A, kind: 'text', props: { text }, lock: 'input' },
    },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
  })
  if (!r.ok) throw new Error('bad doc')
  return r.doc
}

/** In-memory stand-in for the five template store routes. */
function stubServer() {
  const calls: { method: string; path: string }[] = []
  const drafts = new Map<string, { id: string; title: string; updatedAt: number; doc: unknown }>()
  const releases: unknown[] = []
  const installs = new Map<string, unknown>()
  const f = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost')
    const method = init?.method ?? 'GET'
    const path = url.pathname
    calls.push({ method, path })
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    const json = (v: unknown, status = 200) =>
      new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } })
    if (path === '/api/templates/drafts' && method === 'GET')
      return json({ drafts: [...drafts.values()] })
    if (path === '/api/templates/drafts' && method === 'POST') {
      drafts.set(body.doc.templateId, {
        id: body.doc.templateId,
        title: body.doc.title,
        updatedAt: Date.now(),
        doc: body.doc,
      })
      return json({ ok: true }, 201)
    }
    if (path === '/api/templates/drafts' && method === 'DELETE') {
      drafts.delete(url.searchParams.get('id') ?? '')
      return json({ ok: true })
    }
    if (path === '/api/templates/releases' && method === 'GET') return json({ releases })
    if (path === '/api/templates/releases' && method === 'POST') {
      releases.push(body)
      return json({ ok: true }, 201)
    }
    if (path === '/api/templates/installs' && method === 'GET')
      return json({ installs: [...installs.values()] })
    if (path === '/api/templates/installs' && method === 'POST') {
      installs.set(body.id, { id: body.id, installedAt: 1, updatedAt: 1, install: body.install })
      return json({ ok: true }, 201)
    }
    if (path === '/api/templates/installs/updates' && method === 'GET') return json({ updates: [] })
    return json({ error: 'not found' }, 404)
  }
  return { calls, drafts, releases, installs, f: f as typeof fetch }
}

const localStore = new Map<string, string>()
// A window is defined here, so the transport's `typeof window` guard lets its reachability
// announcement through; the stub has to take the event or `fetch` throws before it is answered.
vi.stubGlobal('window', {
  dispatchEvent: () => true,
  localStorage: {
    getItem: (k: string) => localStore.get(k) ?? null,
    setItem: (k: string, v: string) => void localStore.set(k, v),
  },
})

beforeEach(() => {
  localStore.clear()
})

describe('templates-api client', () => {
  it('uploads local-only drafts, releases and installs once', async () => {
    const server = stubServer()
    vi.stubGlobal('fetch', server.f)
    const d = doc('t1', 'a')
    const install = installFromRelease(d, '1.0.0')
    const result = await syncTemplateStoreFromServer({
      drafts: [
        {
          id: 't1',
          updatedAt: 5,
          doc: d,
          releases: [{ version: '1.0.0', createdAt: 1, hash: 'h', doc: d }],
        },
      ],
      installs: [{ id: 'i1', installedAt: 2, install, updates: [] }],
    })
    expect(result.migrated).toBe(2)
    expect(server.drafts.has('t1')).toBe(true)
    expect(server.releases).toHaveLength(1)
    expect(server.installs.has('i1')).toBe(true)
    expect(result.drafts.map((x) => x.id)).toEqual(['t1'])
    expect(result.installs.map((x) => x.id)).toEqual(['i1'])
    expect(localStore.get(TEMPLATE_STORE_MIGRATED_KEY)).toBe('done')
    const posts = server.calls.filter((c) => c.method === 'POST').length
    await syncTemplateStoreFromServer({ drafts: [], installs: [] })
    expect(server.calls.filter((c) => c.method === 'POST')).toHaveLength(posts)
  })

  it('reads drafts with their releases from the server', async () => {
    const server = stubServer()
    vi.stubGlobal('fetch', server.f)
    await saveServerDraft(doc('t2', 'b'))
    const drafts = await fetchServerDrafts()
    expect(drafts.map((d) => [d.id, d.doc.title])).toEqual([['t2', 'T-t2']])
  })

  it('rejects when the routes are unreachable', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('fetch failed')))
    await expect(syncTemplateStoreFromServer({ drafts: [], installs: [] })).rejects.toThrow()
  })
})
