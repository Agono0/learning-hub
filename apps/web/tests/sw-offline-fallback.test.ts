/**
 * PWS-001 with the network off, as far as this box can take it.
 *
 * The claim that matters is not "the page renders" - it is "a navigation still
 * gets an answer with the network down". That needs the real worker and the real
 * route, so this test runs `apps/web/public/sw.js` itself in a sandbox with the
 * browser APIs faked: a cache backed by a Map, and a `fetch` that fails the way
 * an offline browser fails. The route is the real one, called through the fake
 * cache's `add`, so the document that gets precached is the document the route
 * answers.
 *
 * What is faked: Cache Storage, `self` and the event dispatch. What is real:
 * the worker source, the route handler, the rendered page, and the decision to
 * fall back.
 *
 * What this still cannot prove: that a browser installs the worker and serves
 * this to a real offline tab. That needs a booted server and a Chromium service
 * worker, which this box cannot run in a single call; the pull request says so
 * rather than implying otherwise.
 */
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { describe, expect, it } from 'vitest'
import {
  OFFLINE_URL,
  checkOfflinePage,
  renderOfflinePage,
} from '@learning-hub/core/platform/offline-page'
import { GET as offlineRoute } from '../app/offline/route'

const ORIGIN = 'https://app.test'
const src = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')

type Handler = (event: unknown) => void

/** A Cache whose `add` goes through the real route, and whose rest is a Map. */
class SandboxCache {
  readonly entries = new Map<string, Response>()
  constructor(private readonly offline: (url: string) => Promise<Response>) {}
  async add(url: string): Promise<void> {
    this.entries.set(url, await this.offline(url))
  }
  async put(req: { url: string }, res: Response): Promise<void> {
    this.entries.set(req.url, res)
  }
  async match(req: { url: string } | string): Promise<Response | undefined> {
    const key = typeof req === 'string' ? req : req.url
    const direct = this.entries.get(key)
    if (direct) return direct
    return this.entries.get(new URL(key, ORIGIN).pathname)
  }
  async keys(): Promise<{ url: string }[]> {
    return [...this.entries.keys()].map((url) => ({ url }))
  }
  async delete(req: { url: string } | string): Promise<boolean> {
    return this.entries.delete(typeof req === 'string' ? req : req.url)
  }
}

function runWorker() {
  const handlers = new Map<string, Handler[]>()
  const caches = new Map<string, SandboxCache>()

  const offline = async (url: string): Promise<Response> => {
    const path = new URL(url, ORIGIN).pathname
    if (path !== OFFLINE_URL) throw new Error(`offline: ${path} is not precached`)
    return offlineRoute()
  }

  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, handler: Handler) => {
      handlers.set(type, [...(handlers.get(type) ?? []), handler])
    },
    skipWaiting: async () => undefined,
    clients: { claim: async () => undefined, matchAll: async () => [] },
    registration: { showNotification: async () => undefined },
  }

  const sandbox = {
    self,
    caches: {
      open: async (name: string) => {
        if (!caches.has(name)) caches.set(name, new SandboxCache(offline))
        return caches.get(name)!
      },
      keys: async () => [...caches.keys()],
      delete: async (name: string) => caches.delete(name),
    },
    // The network is down: every request fails the way a browser fails offline.
    fetch: async () => {
      throw new TypeError('Failed to fetch')
    },
    Response,
    Headers,
    Request,
    URL,
    console,
  }

  vm.createContext(sandbox)
  vm.runInContext(src, sandbox)

  const fire = (type: string, event: Record<string, unknown> = {}) => {
    const waits: Promise<unknown>[] = []
    const full = {
      ...event,
      waitUntil: (p: Promise<unknown>) => waits.push(p),
      respondWith: (p: Promise<Response>) => {
        waits.push(p)
      },
    }
    for (const handler of handlers.get(type) ?? []) handler(full)
    return Promise.all(waits)
  }

  return { fire, caches }
}

describe('the offline fallback (PWS-001)', () => {
  it('precaches the offline route on install, with the network down', async () => {
    const { fire, caches } = runWorker()
    await fire('install')
    const page = [...caches.values()].find((c) => c.entries.has(OFFLINE_URL))
    expect(page, 'install must precache OFFLINE_URL').toBeTruthy()
    const body = await page!.entries.get(OFFLINE_URL)!.text()
    expect(body).toBe(renderOfflinePage())
  })

  it('answers a failed navigation with the offline page, not a network error', async () => {
    const { fire } = runWorker()
    await fire('install')
    const event = { request: { method: 'GET', mode: 'navigate', url: `${ORIGIN}/reading` } }
    const [response] = (await fire('fetch', event)) as [Response]
    expect(response.status).toBe(200)
    const html = await response.text()
    expect(html).toBe(renderOfflinePage())
    expect(checkOfflinePage(html)).toEqual([])
  })

  it('answers a failed API read with the honest offline JSON, not the page', async () => {
    const { fire } = runWorker()
    await fire('install')
    const event = { request: { method: 'GET', mode: 'cors', url: `${ORIGIN}/api/dashboard` } }
    const [response] = (await fire('fetch', event)) as [Response]
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ ok: false, error: 'offline' })
  })
})
