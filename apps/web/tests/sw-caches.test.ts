/**
 * Runs the real apps/web/public/sw.js in a vm with a fake CacheStorage (spec 17.65 SWK-001).
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import vm from 'node:vm'
import { describe, expect, it } from 'vitest'
import { OFFLINE_URL } from '@learning-hub/core/platform/offline-page'

type Listener = (event: Record<string, unknown>) => void

class FakeCache {
  entries = new Map<string, Response>()
  async add(url: string) {
    this.entries.set(url, new Response('x'))
  }
  async put(req: Request | string, res: Response) {
    const key = typeof req === 'string' ? req : req.url
    this.entries.delete(key)
    this.entries.set(key, res)
  }
  async match(req: Request | string) {
    return this.entries.get(typeof req === 'string' ? req : req.url)
  }
  async keys() {
    return [...this.entries.keys()].map((u) => new Request(u))
  }
  async delete(req: Request | string) {
    return this.entries.delete(typeof req === 'string' ? req : req.url)
  }
}

function harness(fetchImpl: (req: Request) => Promise<Response>) {
  const store = new Map<string, FakeCache>()
  const caches = {
    open: async (n: string) => {
      if (!store.has(n)) store.set(n, new FakeCache())
      return store.get(n) as FakeCache
    },
    keys: async () => [...store.keys()],
    delete: async (n: string) => store.delete(n),
  }
  const listeners = new Map<string, Listener>()
  const self = {
    location: { origin: 'https://app.test' },
    addEventListener: (type: string, fn: Listener) => listeners.set(type, fn),
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  }
  const code = readFileSync(join(__dirname, '../public/sw.js'), 'utf8')
  vm.runInNewContext(code, {
    self,
    caches,
    fetch: fetchImpl,
    URL,
    Response,
    Request,
    Headers,
    Promise,
  })

  /** Fires a fetch event; returns the response, or null when the worker did not handle it. */
  async function fire(url: string, init?: { method?: string; mode?: string }) {
    const req = new Request(url, { method: init?.method ?? 'GET' })
    if (init?.mode) Object.defineProperty(req, 'mode', { value: init.mode })
    let handled: Promise<Response> | null = null
    listeners.get('fetch')?.({
      request: req,
      respondWith: (p: Promise<Response>) => {
        handled = p
      },
    })
    return handled ? await (handled as Promise<Response>) : null
  }
  async function send(type: string) {
    let wait: Promise<unknown> = Promise.resolve()
    listeners.get('message')?.({
      data: { type },
      waitUntil: (p: Promise<unknown>) => {
        wait = p
      },
    })
    await wait
  }
  return { store, fire, send }
}

const ok = async () => new Response('{"ok":true}', { status: 200 })
const offline = async (): Promise<Response> => {
  throw new TypeError('offline')
}

describe('service worker caching (SWK-001)', () => {
  it('ignores non-GET and cross-origin requests', async () => {
    const h = harness(ok)
    expect(await h.fire('https://app.test/api/x', { method: 'POST' })).toBeNull()
    expect(await h.fire('https://other.test/api/x')).toBeNull()
  })

  it('serves a cached API GET offline and 503 JSON when nothing is cached', async () => {
    let up = true
    const h = harness(async () => (up ? ok() : offline()))
    await h.fire('https://app.test/api/decks')
    up = false
    expect((await h.fire('https://app.test/api/decks'))?.status).toBe(200)
    const miss = await h.fire('https://app.test/api/other')
    expect(miss?.status).toBe(503)
    expect(await miss?.json()).toEqual({ ok: false, error: 'offline' })
  })

  it('does not handle or cache an API GET with q or search', async () => {
    const h = harness(ok)
    expect(await h.fire('https://app.test/api/search?q=abc')).toBeNull()
    expect(await h.fire('https://app.test/api/notes?search=x')).toBeNull()
    expect(h.store.get('lh-sw-v2-api')).toBeUndefined()
  })

  it('caps the API cache at 200 entries, oldest first', async () => {
    const h = harness(ok)
    for (let i = 0; i < 201; i += 1) await h.fire(`https://app.test/api/item/${i}`)
    const cache = h.store.get('lh-sw-v2-api') as FakeCache
    expect(cache.entries.size).toBe(200)
    expect(cache.entries.has('https://app.test/api/item/0')).toBe(false)
    expect(cache.entries.has('https://app.test/api/item/200')).toBe(true)
  })

  it('caps the page cache at 40 entries, oldest first', async () => {
    const h = harness(ok)
    for (let i = 0; i < 41; i += 1) await h.fire(`https://app.test/page/${i}`, { mode: 'navigate' })
    const cache = h.store.get('lh-sw-v2-pages') as FakeCache
    expect(cache.entries.size).toBe(40)
    expect(cache.entries.has('https://app.test/page/0')).toBe(false)
  })

  it('falls back to the offline page for an uncached navigation', async () => {
    const h = harness(offline)
    const pages = (await (async () => {
      const c = new FakeCache()
      // The URL comes from the module, so the worker and this test cannot drift.
      await c.add(OFFLINE_URL)
      return c
    })()) as FakeCache
    h.store.set('lh-sw-v2-pages', pages)
    const res = await h.fire('https://app.test/never', { mode: 'navigate' })
    expect(await res?.text()).toBe('x')
  })

  it('clears every cache it owns on the clear message', async () => {
    const h = harness(ok)
    await h.fire('https://app.test/api/decks')
    await h.fire('https://app.test/page/1', { mode: 'navigate' })
    await h.fire('https://app.test/_next/static/a.js')
    expect(h.store.size).toBe(3)
    await h.send('lh-clear-caches')
    expect(h.store.size).toBe(0)
  })
})
