/**
 * The share-scoped loopback exception, end to end: the real guarded transport,
 * the real outboundFetch wrapper chain and the real connect-time pinned fetch.
 *
 * The exception must be impossible to reach by accident: the transport marker
 * alone does nothing, the operator flag alone does nothing, production turns it
 * off at both layers, and only 127.0.0.1 / ::1 are ever allowed.
 */
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import {
  createChannel,
  shareLoopbackDevGate,
  HttpChannelTransport,
  TransportError,
} from '@learning-hub/core/share-channels'
import { outboundFetch, setPinnedFetch } from '@/server/bounded-fetch'
import { AddressRefusedError, createPinnedNodeFetch } from '@/server/pinned-fetch-node'

let server: Server
let baseUrl: string
const FLAG = 'LH_SHARE_ALLOW_HTTP_LOOPBACK'

function manifestBody(): string {
  return JSON.stringify(
    createChannel({
      channelId: 'ch-loop',
      type: 'deck',
      title: 'Loopback',
      authorHandle: 'tester',
      visibility: 'link',
      items: [{ id: 'i1', content: { front: 'Q', back: 'A' } }],
      now: '2026-01-01T00:00:00Z',
    }),
  )
}

beforeAll(async () => {
  server = createServer((req, res) => {
    if (req.url === '/share/channels/ch-hop/manifest') {
      res.writeHead(302, { location: '/share/channels/ch-loop/manifest' })
      res.end()
      return
    }
    if (req.url?.startsWith('/share/channels/ch-loop/manifest')) {
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(manifestBody())
      return
    }
    if (req.url === '/share/channels/ch-redirect/manifest') {
      res.writeHead(302, { location: 'http://10.1.2.3/manifest' })
      res.end()
      return
    }
    res.writeHead(404)
    res.end('{}')
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()))
})

afterEach(() => {
  setPinnedFetch(null)
  vi.unstubAllEnvs()
})

describe('share-scoped loopback exception', () => {
  it('fetches a loopback host when the operator flag is set and the caller opted in', async () => {
    vi.stubEnv(FLAG, '1')
    setPinnedFetch(createPinnedNodeFetch())
    const transport = new HttpChannelTransport({
      baseUrl,
      fetchFn: outboundFetch,
      allowHttpLoopback: true,
    })
    const manifest = await transport.fetchManifest('ch-loop')
    expect(manifest?.channelId).toBe('ch-loop')
  })

  it('refuses loopback in the transport when the caller did not opt in', async () => {
    vi.stubEnv(FLAG, '1')
    setPinnedFetch(createPinnedNodeFetch())
    const transport = new HttpChannelTransport({ baseUrl, fetchFn: outboundFetch })
    await expect(transport.fetchManifest('ch-loop')).rejects.toMatchObject({ code: 'host-refused' })
  })

  it('refuses at the pin when the marker is missing, even with the flag set', async () => {
    vi.stubEnv(FLAG, '1')
    const pinned = createPinnedNodeFetch()
    await expect(pinned(`${baseUrl}/share/channels/ch-loop/manifest`)).rejects.toBeInstanceOf(
      AddressRefusedError,
    )
  })

  it('refuses at the pin when the operator flag is missing, even with the marker', async () => {
    vi.stubEnv(FLAG, '')
    const pinned = createPinnedNodeFetch()
    const init = { [Symbol.for('learning-hub.share-loopback')]: true } as RequestInit
    await expect(pinned(`${baseUrl}/share/channels/ch-loop/manifest`, init)).rejects.toBeInstanceOf(
      AddressRefusedError,
    )
  })

  it('refuses in production at both layers', async () => {
    vi.stubEnv(FLAG, '1')
    vi.stubEnv('NODE_ENV', 'production')
    const pinned = createPinnedNodeFetch()
    const init = { [Symbol.for('learning-hub.share-loopback')]: true } as RequestInit
    await expect(pinned(`${baseUrl}/share/channels/ch-loop/manifest`, init)).rejects.toBeInstanceOf(
      AddressRefusedError,
    )

    setPinnedFetch(pinned)
    const transport = new HttpChannelTransport({
      baseUrl,
      fetchFn: outboundFetch,
      allowHttpLoopback: shareLoopbackDevGate(process.env),
    })
    await expect(transport.fetchManifest('ch-loop')).rejects.toMatchObject({ code: 'host-refused' })
  })

  it('allows only the exact loopback sockets and no other private addresses', async () => {
    vi.stubEnv(FLAG, '1')
    const pinned = createPinnedNodeFetch()
    const init = { [Symbol.for('learning-hub.share-loopback')]: true } as RequestInit
    // ::1 is allowed through the address check; the connection then fails on its
    // own (nothing listening), which is not an AddressRefusedError.
    await expect(
      pinned('http://[::1]:9/share/channels/x/manifest', init),
    ).rejects.not.toBeInstanceOf(AddressRefusedError)
    for (const host of ['127.0.0.2', '10.1.2.3', '192.168.0.1', '169.254.1.1', '100.64.0.1']) {
      await expect(pinned(`http://${host}/share/channels/x/manifest`, init)).rejects.toBeInstanceOf(
        AddressRefusedError,
      )
    }
  })

  it('still refuses a loopback host that redirects to a private address', async () => {
    vi.stubEnv(FLAG, '1')
    setPinnedFetch(createPinnedNodeFetch())
    const redirecting = new HttpChannelTransport({
      baseUrl,
      fetchFn: outboundFetch,
      allowHttpLoopback: true,
    })
    const failing = await redirecting.fetchManifest('ch-redirect').catch((e: unknown) => e)
    expect(failing).toBeInstanceOf(TransportError)
    expect((failing as TransportError).code).toBe('host-refused')
  })
})

it('keeps the marker over a same-origin redirect through the real pin', async () => {
  vi.stubEnv(FLAG, '1')
  setPinnedFetch(createPinnedNodeFetch())
  const transport = new HttpChannelTransport({
    baseUrl,
    fetchFn: outboundFetch,
    allowHttpLoopback: true,
  })
  expect((await transport.fetchManifest('ch-hop'))?.channelId).toBe('ch-loop')
})

it('connects to an actual IPv6 loopback socket through the guarded transport and pin', async () => {
  vi.stubEnv(FLAG, '1')
  const ipv6 = createServer((_req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(manifestBody())
  })
  await new Promise<void>((resolve, reject) => {
    ipv6.once('error', reject)
    ipv6.listen(0, '::1', resolve)
  })
  try {
    setPinnedFetch(createPinnedNodeFetch())
    const transport = new HttpChannelTransport({
      baseUrl: `http://[::1]:${(ipv6.address() as AddressInfo).port}`,
      fetchFn: outboundFetch,
      allowHttpLoopback: true,
    })
    expect((await transport.fetchManifest('ch-loop'))?.channelId).toBe('ch-loop')
  } finally {
    await new Promise<void>((resolve) => ipv6.close(() => resolve()))
  }
})
