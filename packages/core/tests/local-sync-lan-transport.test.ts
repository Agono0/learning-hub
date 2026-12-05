/**
 * LAN session transport (spec 26-local-sync LSYN-001, LSYN-019): the paired-LAN policy is
 * hardcoded on, TLS stays required, every request carries the session proof headers, and the
 * channel endpoint shape is reused over the peer's listener.
 */
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { createChannel, type ChannelManifest } from '../src/share-channels'
import {
  LAN_SESSION_ID_HEADER,
  LAN_SESSION_TOKEN_HEADER,
  LanTransport,
} from '../src/local-sync/lan-transport'

function manifest(): ChannelManifest {
  return createChannel({
    channelId: 'ch-phys',
    type: 'deck',
    title: 'Physics',
    authorHandle: 'falcon',
    visibility: 'link',
    items: [{ id: 'p1', content: { front: 'Speed of light?', back: 'c' } }],
    now: '2026-01-01T00:00:00Z',
  })
}

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function transport(overrides: Partial<ConstructorParameters<typeof LanTransport>[0]> = {}) {
  return new LanTransport({
    baseUrl: 'https://192.168.1.20:5317',
    fetchFn: async () => jsonResponse(200, manifest()),
    sessionId: 'session-1',
    sessionToken: 'proof-1',
    sleepFn: async () => {},
    ...overrides,
  })
}

describe('LanTransport', () => {
  it('fetches a manifest from a paired peer over https LAN, with the session headers', async () => {
    let seenUrl = ''
    let seenSession = ''
    let seenToken = ''
    const t = transport({
      fetchFn: async (input, init) => {
        seenUrl = String(input)
        const headers = new Headers(init?.headers)
        seenSession = headers.get(LAN_SESSION_ID_HEADER) ?? ''
        seenToken = headers.get(LAN_SESSION_TOKEN_HEADER) ?? ''
        return jsonResponse(200, manifest())
      },
    })
    const got = await t.fetchManifest('ch-phys')
    expect(got?.title).toBe('Physics')
    expect(seenUrl).toBe('https://192.168.1.20:5317/share/channels/ch-phys/manifest')
    expect(seenSession).toBe('session-1')
    expect(seenToken).toBe('proof-1')
  })

  it('sends the session headers on publishes too', async () => {
    let seenToken: string | null = null
    const t = transport({
      fetchFn: async (_input, init) => {
        seenToken = new Headers(init?.headers).get(LAN_SESSION_TOKEN_HEADER)
        return jsonResponse(200, { accepted: true })
      },
    })
    await t.publishManifest(manifest())
    expect(seenToken).toBe('proof-1')
  })

  it('admits mDNS .local names and private v6 for paired sessions', async () => {
    for (const baseUrl of ['https://desk-mac.local:5317', 'https://[fd00::9]:5317']) {
      const t = transport({ baseUrl })
      const got = await t.fetchManifest('ch-phys')
      expect(got?.channelId).toBe('ch-phys')
    }
  })

  it('refuses plain http for LAN addresses: TLS comes from the pairing exchange', async () => {
    let calls = 0
    const t = transport({
      baseUrl: 'http://192.168.1.20:5317',
      fetchFn: async () => {
        calls += 1
        return jsonResponse(200, manifest())
      },
    })
    await expect(t.fetchManifest('ch-phys')).rejects.toMatchObject({ code: 'host-refused' })
    expect(calls).toBe(0)
  })

  it('keeps refusing non-LAN private-adjacent destinations like loopback', async () => {
    const t = transport({ baseUrl: 'https://127.0.0.1:5317' })
    await expect(t.fetchManifest('ch-phys')).rejects.toMatchObject({ code: 'host-refused' })
  })

  it('maps a 404 from the listener to not-found without retrying', async () => {
    let calls = 0
    const t = transport({
      fetchFn: async () => {
        calls += 1
        return jsonResponse(404, { error: 'gone' })
      },
    })
    await expect(t.fetchManifest('ch-phys')).rejects.toMatchObject({
      code: 'not-found',
      status: 404,
    })
    expect(calls).toBe(1)
  })
})

describe('LanTransport over a real loopback listener (dev gate)', () => {
  let server: Server
  let baseUrl = ''
  let lastSessionHeader: string | null = null

  beforeAll(async () => {
    server = createServer((req, res) => {
      lastSessionHeader = (req.headers[LAN_SESSION_ID_HEADER] as string) ?? null
      if (!req.url?.startsWith('/share/channels/')) {
        res.writeHead(404).end()
        return
      }
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify(manifest()))
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  })

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve))
  })

  it('serves a session against a local listener through the loopback dev gate', async () => {
    const t = transport({
      baseUrl,
      allowHttpLoopback: true,
      fetchFn: (input, init) => globalThis.fetch(input, init),
    })
    const got = await t.fetchManifest('ch-phys')
    expect(got?.title).toBe('Physics')
    expect(lastSessionHeader).toBe('session-1')
  })
})
