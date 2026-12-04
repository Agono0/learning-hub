/**
 * The worker reports and frees the bytes its caches hold (CRL-005, spec 17.08): `lh-cache-bytes`
 * answers the sum, and `lh-clear-caches` answers how much it freed.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import vm from 'node:vm'
import { describe, expect, it } from 'vitest'

type Listener = (event: Record<string, unknown>) => void

function worker(entries: Record<string, Record<string, string>>) {
  const store = new Map(
    Object.entries(entries).map(([n, rows]) => [n, new Map(Object.entries(rows))]),
  )
  const caches = {
    keys: async () => [...store.keys()],
    delete: async (n: string) => store.delete(n),
    open: async (n: string) => {
      const rows = store.get(n) ?? new Map<string, string>()
      return {
        keys: async () => [...rows.keys()].map((u) => new Request(`https://app.test/${u}`)),
        match: async (req: Request) =>
          new Response(rows.get(new URL(req.url).pathname.slice(1)) ?? ''),
        add: async () => {},
      }
    },
  }
  const listeners = new Map<string, Listener>()
  const self = {
    location: { origin: 'https://app.test' },
    addEventListener: (t: string, fn: Listener) => listeners.set(t, fn),
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  }
  vm.runInNewContext(readFileSync(join(__dirname, '../public/sw.js'), 'utf8'), {
    self,
    caches,
    fetch: async () => new Response('x'),
    URL,
    Response,
    Request,
    Headers,
    Promise,
  })
  async function ask(type: string): Promise<Record<string, unknown>> {
    let reply: Record<string, unknown> = {}
    let wait: Promise<unknown> = Promise.resolve()
    listeners.get('message')?.({
      data: { type },
      ports: [{ postMessage: (m: Record<string, unknown>) => (reply = m) }],
      waitUntil: (p: Promise<unknown>) => (wait = p),
    })
    await wait
    return reply
  }
  return { ask, store }
}

describe('service worker cache size message', () => {
  it('sums the owned caches and ignores the ones it does not own', async () => {
    const w = worker({
      'lh-sw-v2-api': { a: '12345', b: '123' },
      'lh-sw-v2-static': { c: '1234567890' },
      'other-cache': { d: 'x'.repeat(500) },
    })
    expect((await w.ask('lh-cache-bytes')).bytes).toBe(18)
  })

  it('reports the bytes it freed and leaves other caches alone', async () => {
    const w = worker({ 'lh-sw-v2-api': { a: '12345' }, 'other-cache': { d: 'xx' } })
    expect(await w.ask('lh-clear-caches')).toEqual({ ok: true, bytes: 5 })
    expect([...w.store.keys()]).toEqual(['other-cache'])
  })
})
