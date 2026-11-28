import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { describe, expect, it } from 'vitest'
import { createPinnedLookup, createPinnedNodeFetch } from '../src/node/pinned-fetch'

describe('shared Node address pin', () => {
  it.each([
    '10.0.0.1',
    '127.0.0.1',
    '169.254.1.1',
    '172.16.0.1',
    '100.64.0.1',
    '::1',
    'fd00::1',
    'fe80::1',
    '::ffff:127.0.0.1',
  ])('refuses DNS answer %s', async (address) => {
    const lookup = createPinnedLookup({
      resolve: async () => [{ address, family: address.includes(':') ? 6 : 4 }],
    })
    const error = await new Promise<Error | null>((resolve) =>
      lookup('public.example', {}, (err) => resolve(err)),
    )
    expect(error?.name).toBe('AddressRefusedError')
  })
  it('refuses a mixed public/private DNS answer rather than selecting the public one', async () => {
    const lookup = createPinnedLookup({
      resolve: async () => [
        { address: '8.8.8.8', family: 4 },
        { address: '10.0.0.1', family: 4 },
      ],
    })
    expect(
      await new Promise((resolve) => lookup('public.example', {}, (err) => resolve(err?.name))),
    ).toBe('AddressRefusedError')
  })
  it('returns redirects without following and supports streamed socket cancellation', async () => {
    const server = createServer((req, res) => {
      if (req.url === '/redirect') {
        res.writeHead(302, { location: 'http://10.0.0.1/' })
        res.end()
        return
      }
      res.writeHead(200)
      res.write('first')
      const timer = setInterval(() => res.write('next'), 5)
      res.on('close', () => clearInterval(timer))
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    try {
      const port = (server.address() as AddressInfo).port
      const fetch = createPinnedNodeFetch({
        resolve: async () => [{ address: '127.0.0.1', family: 4 }],
        isAllowedAddress: () => true,
      })
      const redirect = await fetch(`http://test.example:${port}/redirect`)
      expect(redirect.status).toBe(302)
      const response = await fetch(`http://test.example:${port}/stream`)
      const reader = response.body!.getReader()
      expect((await reader.read()).done).toBe(false)
      await reader.cancel()
      await expect(fetch(`http://test.example:${port}/`, { method: 'POST' })).rejects.toThrow(
        'GET and HEAD',
      )
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()))
    }
  })
})

// The pin returns 3xx unchanged. Redirect policy belongs to the transport,
// which revalidates every hop and asks the pin to resolve each connection.
describe('share transport redirects over the real pin', () => {
  it('follows same-origin redirects, caps hops and refuses private targets before fetching', async () => {
    const { createChannel } = await import('../src/share-channels/engine')
    const { HttpChannelTransport, InMemoryChannelSyncStore, SyncCoordinator } =
      await import('../src/share-channels/transport')
    const manifest = createChannel({
      channelId: 'redirect-proof',
      type: 'deck',
      title: 'Redirect proof',
      authorHandle: 'tester',
      visibility: 'link',
      items: [{ id: 'one', content: { front: 'q', back: 'a' } }],
    })
    const paths: string[] = []
    let mode: 'success' | 'limit' | 'cross-origin' | 'private' = 'success'
    let lookups = 0
    const server = createServer((req, res) => {
      const path = req.url!
      paths.push(path)
      if (mode === 'success' && path === '/final') {
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify(manifest))
        return
      }
      const next =
        mode === 'private'
          ? 'http://10.0.0.1/private'
          : mode === 'cross-origin'
            ? 'http://other.example/other'
            : mode === 'limit'
              ? `/hop-${paths.length}`
              : '/final'
      res.writeHead(302, { location: next })
      res.end()
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    try {
      const port = (server.address() as AddressInfo).port
      // Explicit test-only address override permits the fixture socket. The
      // public https host and TLS are not needed to prove redirect sequencing.
      const pin = createPinnedNodeFetch({
        resolve: async () => {
          lookups++
          return [{ address: '127.0.0.1', family: 4 }]
        },
        isAllowedAddress: () => true,
      })
      const transport = () =>
        new HttpChannelTransport({
          baseUrl: `http://localhost:${port}`,
          fetchFn: (input, init) => pin(String(input), init),
          allowHttpLoopback: true,
          maxAttempts: 1,
        })
      const store = new InMemoryChannelSyncStore()
      store.saveSubscription({
        channelId: manifest.channelId,
        localVersion: 0,
        subscribedAt: new Date().toISOString(),
        lastSyncAt: null,
      })
      const record = await new SyncCoordinator({ store, transport: transport() }).syncChannel(
        manifest.channelId,
      )
      expect(record.outcome).toBe('updated')
      expect(paths).toEqual(['/share/channels/redirect-proof/manifest', '/final'])
      expect(lookups).toBe(2)
      for (const refusal of ['cross-origin', 'private'] as const) {
        mode = refusal
        paths.length = 0
        await expect(transport().fetchManifest(manifest.channelId)).rejects.toMatchObject({
          code: 'host-refused',
        })
        expect(paths).toHaveLength(1)
      }
      mode = 'limit'
      paths.length = 0
      await expect(transport().fetchManifest(manifest.channelId)).rejects.toMatchObject({
        code: 'host-refused',
      })
      expect(paths).toHaveLength(4) // Initial request plus at most three followed hops.
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()))
    }
  })
})
