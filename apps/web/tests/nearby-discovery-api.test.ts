/**
 * /api/nearby/discovery (spec 26 DISC-001, DISC-004, DISC-010).
 *
 * The chain that matters: the sheet asks for a scan, a query goes out on the transport, a peer's
 * mDNS response comes back through it, and the peer is on the list the sheet reads. The socket is
 * a recording fake, so nothing here touches a network.
 */
import { describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildResponse, serviceRecords } from '@learning-hub/core'

// A scan now stores what it saw, so this test owns a throwaway database like the other nearby
// tests do; nothing here may touch the developer database.
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-nearby-discovery-')), 't.db')

const h = vi.hoisted(() => ({
  sent: [] as Uint8Array[],
  inbound: null as null | ((bytes: Uint8Array) => void),
  failNext: false,
  closed: 0,
}))

vi.mock('@/server/nearby/discovery-singleton', async () => {
  const { createDiscoveryService } = await import('@/server/nearby/discovery-service')
  return {
    discoveryService: createDiscoveryService({
      transportFactory: (onMessage, onError) => {
        if (h.failNext) {
          h.failNext = false
          onError('no multicast route')
        }
        h.inbound = onMessage
        return {
          send: (bytes: Uint8Array) => {
            h.sent.push(bytes)
          },
          close: () => {
            h.closed += 1
          },
        }
      },
    }),
  }
})

type Route = typeof import('@/server/handlers/nearby/discovery/route')
const URL_BASE = 'http://localhost/api/nearby/discovery'
let route: Route

async function load() {
  route ??= await import('@/server/handlers/nearby/discovery/route')
  return route
}

function post(body: unknown, headers: Record<string, string> = {}) {
  return load().then((H) =>
    H.POST(
      new Request(URL_BASE, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      }),
    ),
  )
}

/** A peer's answer: a PTR, an SRV and a TXT for one advertised instance. */
function peerAnswer(instanceName: string): Uint8Array {
  return buildResponse({
    answers: serviceRecords({
      instanceName,
      port: 51234,
      hostName: 'kitchen.local.',
      addresses: ['192.168.1.9'],
      txt: { version: 1, capabilities: [], deviceId: 'dev-kitchen' },
    }),
  })
}

describe('POST /api/nearby/discovery', () => {
  it('starts a scan and sends a query on the transport', async () => {
    const H = await load()
    const res = await H.POST(
      new Request(URL_BASE, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'start', instanceName: 'Study desktop' }),
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      discovery: { state: string; advertising: boolean; advertisingUnavailable: string | null }
    }
    expect(body.discovery.state).toBe('scanning')
    // Advertising is refused honestly until a listener exists to point the SRV record at.
    expect(body.discovery.advertising).toBe(false)
    expect(body.discovery.advertisingUnavailable).toBeTruthy()
    expect(h.sent.length).toBeGreaterThan(0)
  })

  it('lists a peer that answered, resolved, and drops it when scanning stops', async () => {
    const H = await load()
    await post({ action: 'start', instanceName: 'Study desktop' })
    expect(h.inbound).toBeTruthy()
    h.inbound?.(peerAnswer('Kitchen laptop'))

    const list = (await (await H.GET(new Request(URL_BASE))).json()) as {
      discovery: { peers: { instanceName: string; state: string; port?: number }[] }
    }
    const peer = list.discovery.peers.find((entry) => entry.instanceName === 'Kitchen laptop')
    expect(peer?.state).toBe('resolved')
    expect(peer?.port).toBe(51234)

    const stopped = await post({ action: 'stop' })
    expect(stopped.status).toBe(200)
    expect(((await stopped.json()) as { discovery: { state: string } }).discovery.state).toBe(
      'idle',
    )
  })

  it('answers 503 when the socket cannot open, and says why', async () => {
    const H = await load()
    h.failNext = true
    const res = await H.POST(
      new Request(URL_BASE, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'start', instanceName: 'Study desktop' }),
      }),
    )
    expect(res.status).toBe(503)
    expect(((await res.json()) as { error: string }).error).toContain('multicast')
  })

  it('requires a principal before it touches the socket', async () => {
    const H = await load()
    const res = await H.GET(
      new Request(URL_BASE, { headers: { authorization: 'Bearer something' } }),
    )
    expect(res.status).toBe(401)
  })

  it('prunes sightings that went away long ago when a scan starts', async () => {
    const { discoveredPeersRepo } = await import('@learning-hub/db')
    const { SERVICE_TYPE } = await import('@learning-hub/core')
    const longAgo = Date.now() - 10 * 24 * 60 * 60_000
    discoveredPeersRepo.upsertDiscoveredPeer({
      instanceName: 'gone-long-ago',
      serviceType: SERVICE_TYPE,
      transport: 'lan',
      host: '192.168.1.44',
      port: 5000,
      txt: '{}',
      firstSeen: longAgo,
      lastSeen: longAgo,
      state: 'lost',
    })
    discoveredPeersRepo.upsertDiscoveredPeer({
      instanceName: 'gone-recently',
      serviceType: SERVICE_TYPE,
      transport: 'lan',
      host: '192.168.1.45',
      port: 5001,
      txt: '{}',
      firstSeen: Date.now() - 1_000,
      lastSeen: Date.now() - 1_000,
      state: 'lost',
    })
    await post({ action: 'start', instanceName: 'pruner' })
    const names = discoveredPeersRepo
      .listDiscoveredPeers({ includeLost: true })
      .map((row) => row.instanceName)
    expect(names).not.toContain('gone-long-ago')
    expect(names).toContain('gone-recently')
  })
})
