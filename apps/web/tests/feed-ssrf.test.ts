/**
 * SSRF boundary for calendar feed refresh (CAL-006). No external network: the
 * resolver is injected, and the only socket opened is to a loopback test server
 * that stands in for a "public" host.
 *
 * What is proved here:
 * - literal private addresses are refused before any request (IPv4 and IPv6);
 * - a public NAME that resolves to a private address is refused by the pinned
 *   lookup, for every private class, and so is a mixed public+private answer;
 * - every redirect hop is checked, both literal targets and names that resolve
 *   private;
 * - the address connected to is the address that was validated: the resolver is
 *   asked once per request, so a rebind between check and connect cannot happen;
 * - with no pinned transport registered on Node the fetch fails closed and the
 *   global fetch is never called.
 */
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { fetchFeedText } from '@/server/feed-fetch'
import { setPinnedFetch } from '@/server/bounded-fetch'
import { createPinnedNodeFetch } from '@/server/pinned-fetch-node'

const never = vi.fn(async () => new Response('x'))
afterEach(() => never.mockClear())
afterAll(() => setPinnedFetch(null))

const LITERALS = [
  '10.0.0.1',
  '127.0.0.1',
  '169.254.169.254',
  '172.16.0.1',
  '172.31.255.255',
  '192.168.1.1',
  '100.64.0.1',
  '0.0.0.0',
  '[::1]',
  '[fd00::1]',
  '[fc00::1]',
  '[fe80::1]',
  '[::ffff:127.0.0.1]',
  '[::ffff:10.0.0.1]',
  'localhost',
  'printer.local',
]

describe('literal private hosts', () => {
  it.each(LITERALS)('%s is refused before any request', async (host) => {
    const r = await fetchFeedText(`https://${host}/a.ics`, never as unknown as typeof fetch)
    expect(r).toEqual({ ok: false, error: 'private-host' })
    expect(never).not.toHaveBeenCalled()
  })
  it('webcal literals are refused too', async () => {
    const r = await fetchFeedText('webcal://10.0.0.1/a.ics', never as unknown as typeof fetch)
    expect(r).toEqual({ ok: false, error: 'private-host' })
  })
})

const PRIVATE_ANSWERS: Array<[string, number]> = [
  ['10.1.2.3', 4],
  ['127.0.0.1', 4],
  ['169.254.169.254', 4],
  ['172.16.5.5', 4],
  ['192.168.0.9', 4],
  ['100.64.1.1', 4],
  ['::1', 6],
  ['fd12:3456::1', 6],
  ['fe80::1', 6],
  ['::ffff:10.0.0.1', 6],
]

describe('public name resolving to a private address (pinned lookup)', () => {
  it.each(PRIVATE_ANSWERS)('answer %s is refused', async (address, family) => {
    const pinned = createPinnedNodeFetch({ resolve: async () => [{ address, family }] })
    const r = await fetchFeedText('https://calendar.example.test/a.ics', pinned)
    expect(r).toEqual({ ok: false, error: 'private-host' })
  })
  it('a mixed public and private answer is refused, never partly used', async () => {
    const pinned = createPinnedNodeFetch({
      resolve: async () => [
        { address: '93.184.216.34', family: 4 },
        { address: '10.0.0.7', family: 4 },
      ],
    })
    const r = await fetchFeedText('https://calendar.example.test/a.ics', pinned)
    expect(r).toEqual({ ok: false, error: 'private-host' })
  })
})

describe('redirect hops', () => {
  const redirectTo = (location: string, thenPinned?: ReturnType<typeof createPinnedNodeFetch>) =>
    (async (u: string, init?: RequestInit) =>
      u.includes('feed.example.test')
        ? new Response(null, { status: 302, headers: { location } })
        : thenPinned!(u, init)) as unknown as typeof fetch

  it('refuses a redirect to a literal private address without requesting it', async () => {
    const f = vi.fn(redirectTo('https://169.254.169.254/latest/meta-data/'))
    expect(await fetchFeedText('https://feed.example.test/a.ics', f)).toEqual({
      ok: false,
      error: 'private-host',
    })
    expect(f).toHaveBeenCalledTimes(1)
  })
  it('refuses a redirect to a name that resolves private', async () => {
    const pinned = createPinnedNodeFetch({
      resolve: async () => [{ address: '10.9.9.9', family: 4 }],
    })
    const r = await fetchFeedText(
      'https://feed.example.test/a.ics',
      redirectTo('https://rebind.example.test/a.ics', pinned),
    )
    expect(r).toEqual({ ok: false, error: 'private-host' })
  })
  it('refuses a redirect to http and to a credentialed URL', async () => {
    for (const loc of ['http://example.org/a.ics', 'https://user:pw@example.org/a.ics']) {
      const r = await fetchFeedText('https://feed.example.test/a.ics', redirectTo(loc))
      expect(r).toEqual({ ok: false, error: 'private-host' })
    }
  })
})

describe('the validated address is the connected address', () => {
  let server: http.Server
  let port = 0
  const seen: Array<string | undefined> = []
  beforeAll(async () => {
    server = http.createServer((req, res) => {
      seen.push(req.headers.host)
      res.writeHead(200, { 'content-type': 'text/calendar' })
      res.end('BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n')
    })
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
    port = (server.address() as AddressInfo).port
  })
  afterAll(() => server.close())

  it('resolves once per request, so a later rebind cannot change the target', async () => {
    let calls = 0
    // First answer is the test server (allowed by the injected policy). Any second
    // resolution would return a private address, which must never be reached.
    const resolve = async () => {
      calls++
      return calls === 1
        ? [{ address: '127.0.0.1', family: 4 }]
        : [{ address: '10.0.0.5', family: 4 }]
    }
    const pinned = createPinnedNodeFetch({
      resolve,
      isAllowedAddress: (a) => a === '127.0.0.1',
    })
    const res = await pinned(`http://rebind.example.test:${port}/a.ics`)
    expect(res.status).toBe(200)
    expect(calls).toBe(1)
    // The Host header keeps the name; the socket went to the validated address.
    expect(seen.at(-1)).toBe(`rebind.example.test:${port}`)
    await res.body?.cancel()
  })
})

describe('transport is mandatory', () => {
  it('fails closed on Node when no pinned fetch is registered, and never uses global fetch', async () => {
    setPinnedFetch(null)
    const spy = vi.spyOn(globalThis, 'fetch')
    const r = await fetchFeedText('https://calendar.example.org/a.ics')
    expect(r).toEqual({ ok: false, error: 'network' })
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })
})

describe('native (non-Node) decision path', () => {
  const realRelease = Object.getOwnPropertyDescriptor(process, 'release')!
  afterEach(() => Object.defineProperty(process, 'release', realRelease))

  it('refuses to refresh a feed through the bridge, which only gets name checks', async () => {
    setPinnedFetch(null)
    const bridge = vi.fn(async () => new Response('BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n'))
    const { setRemoteFetch } = await import('@/server/net')
    setRemoteFetch(bridge)
    Object.defineProperty(process, 'release', {
      value: { name: 'tauri-worker' },
      configurable: true,
    })
    try {
      const r = await fetchFeedText('https://calendar.example.org/a.ics')
      expect(r).toEqual({ ok: false, error: 'unavailable' })
      expect(bridge).not.toHaveBeenCalled()
      // Other callers keep the bridge: this is a feed-only decision.
      const { boundedFetchText } = await import('@/server/bounded-fetch')
      const ok = await boundedFetchText('https://calendar.example.org/a.ics', {
        maxBytes: 1000,
        timeoutMs: 5000,
      })
      expect(ok.ok).toBe(true)
      expect(bridge).toHaveBeenCalledTimes(1)
    } finally {
      setRemoteFetch((u, i) => fetch(u, i))
    }
  })
})
