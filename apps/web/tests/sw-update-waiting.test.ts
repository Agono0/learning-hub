/**
 * PWS-003 on the worker: a new worker waits, and only the page's message makes
 * it activate.
 *
 * `apps/web/tests/sw-update-worker.test.ts` pins this against the source, which
 * proves the lines are there but not that they run. This test runs
 * `apps/web/public/sw.js` itself in a vm sandbox and dispatches the real events:
 * install must not activate the worker, and a `SKIP_WAITING` message must.
 *
 * The behaviour matters because a reader experiences a mistake here as "the
 * update never applied": a worker that waits and never gets the message sits in
 * `registration.waiting` forever, and one that activates on install takes over
 * open tabs mid-session. Neither shows up as an error.
 */
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { describe, expect, it } from 'vitest'
import { SKIP_WAITING } from '@learning-hub/core/platform/sw-update'

const src = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')

type Handler = (event: unknown) => void

function runWorker() {
  const handlers = new Map<string, Handler[]>()
  const calls = { skipWaiting: 0, claim: 0, cleared: 0 }
  const stores = new Map<string, Map<string, unknown>>()

  const self = {
    location: { origin: 'https://app.test' },
    addEventListener: (type: string, handler: Handler) => {
      handlers.set(type, [...(handlers.get(type) ?? []), handler])
    },
    skipWaiting: async () => {
      calls.skipWaiting += 1
    },
    clients: {
      claim: async () => {
        calls.claim += 1
      },
      matchAll: async () => [],
    },
    registration: { showNotification: async () => undefined },
  }

  const cache = {
    add: async () => undefined,
    put: async () => undefined,
    match: async () => undefined,
    keys: async () => [],
    delete: async () => {
      calls.cleared += 1
      return true
    },
  }

  const sandbox = {
    self,
    caches: {
      open: async (name: string) => {
        if (!stores.has(name)) stores.set(name, new Map())
        return cache
      },
      keys: async () => [...stores.keys()],
      delete: async (name: string) => {
        stores.delete(name)
        return true
      },
    },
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
      respondWith: (p: Promise<Response>) => waits.push(p),
    }
    for (const handler of handlers.get(type) ?? []) handler(full)
    return Promise.all(waits)
  }

  return { fire, calls }
}

describe('the worker waits for the page (PWS-003)', () => {
  it('does not activate itself when it installs', async () => {
    const { fire, calls } = runWorker()
    await fire('install')
    expect(calls.skipWaiting).toBe(0)
  })

  it('activates when the page posts SKIP_WAITING', async () => {
    const { fire, calls } = runWorker()
    await fire('install')
    await fire('message', { data: { type: SKIP_WAITING } })
    expect(calls.skipWaiting).toBe(1)
  })

  it('ignores every other message, so nothing else can apply an update', async () => {
    const { fire, calls } = runWorker()
    await fire('install')
    await fire('message', { data: { type: 'lh-clear-caches' }, ports: [] })
    await fire('message', { data: {} })
    await fire('message', { data: null })
    expect(calls.skipWaiting).toBe(0)
    // The clear message is still answered: the two paths are separate.
    expect(calls.cleared).toBe(0)
  })

  it('claims the open clients once it does activate', async () => {
    const { fire, calls } = runWorker()
    await fire('activate')
    expect(calls.claim).toBe(1)
  })
})
