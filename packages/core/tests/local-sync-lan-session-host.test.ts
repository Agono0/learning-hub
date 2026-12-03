/** Spec 26 DISC-004, DISC-009 rule 5, LSYN-017 rule 5: the host that ties discovery to the listener. */
import { describe, expect, it } from 'vitest'

import { SERVICE_TYPE } from '../src/discovery/constants'
import { DiscoveryController } from '../src/discovery/controller'
import { decodeDnsMessage } from '../src/discovery/wire'
import { LanSessionServer } from '../src/local-sync/lan-server'
import type { LanConnection, LanReadResult } from '../src/local-sync/lan-server'
import { LanSessionHost } from '../src/local-sync/lan-session-host'

const service = {
  instanceName: 'Kitchen',
  port: 0,
  hostName: 'kitchen.local.',
  addresses: ['192.168.1.42'],
  txt: { version: 1, capabilities: ['lan' as const], deviceId: 'a1b2c3d4e5f60718' },
}

function makeHost() {
  let nowMs = 0
  const sent: Uint8Array[] = []
  const closedPorts: number[] = []
  const discovery = new DiscoveryController({
    service,
    deviceId: 'a1b2c3d4e5f60718',
    now: () => nowMs,
    random: () => 0,
    transport: { send: (bytes) => sent.push(bytes), close: () => {} },
    interfaces: () => ['wifi'],
  })
  const server = new LanSessionServer({
    sessionId: 'session-1',
    sessionToken: 'proof',
    handlers: {
      manifest: () => ({ status: 200 }),
      fetchChunk: () => ({ status: 200 }),
      pushChunk: () => ({ status: 201 }),
      ack: () => ({ status: 204 }),
    },
  })
  const host = new LanSessionHost({
    server,
    discovery,
    binder: {
      bind: () => ({ port: 41_237 }),
      close: (port) => closedPorts.push(port),
    },
    instanceName: 'Kitchen',
  })
  return { host, server, discovery, sent, closedPorts, advance: (ms: number) => (nowMs += ms) }
}

class FakeConnection implements LanConnection {
  written: unknown[] = []
  closed = false
  private readonly chunks: LanReadResult[]
  constructor(chunks: LanReadResult[]) {
    this.chunks = chunks
  }
  async read(): Promise<LanReadResult> {
    return this.chunks.shift() ?? { ok: true, bytes: new Uint8Array(0) }
  }
  async write(response: unknown): Promise<void> {
    this.written.push(response)
  }
  async close(): Promise<void> {
    this.closed = true
  }
}

function head(path: string, token = 'proof'): Uint8Array {
  const lines = [
    `GET ${path} HTTP/1.1`,
    'host: 192.168.1.42:41237',
    'x-lh-local-session: session-1',
    `x-lh-local-session-token: ${token}`,
  ]
  return new TextEncoder().encode(`${lines.join('\r\n')}\r\n\r\n`)
}

describe('lan session host', () => {
  it('binds first and advertises the granted port in the SRV record', () => {
    const { host, discovery, sent } = makeHost()
    const session = host.start()
    expect(session.port).toBe(41_237)
    expect(discovery.isAdvertising).toBe(true)
    const srvs = sent
      .flatMap((bytes) => decodeDnsMessage(bytes).answers)
      .filter((record) => record.data.type === 'SRV')
    expect(srvs.length).toBeGreaterThan(0)
    expect(srvs[0]?.data).toMatchObject({ port: 41_237, target: 'kitchen.local.' })
  })

  it('is idempotent on start, so a second call cannot rebind the port', () => {
    const { host } = makeHost()
    const first = host.start()
    const second = host.start()
    expect(second).toBe(first)
  })

  it('sends the goodbye before closing the listener and keeps the port out of circulation', () => {
    const { host, discovery, sent, closedPorts } = makeHost()
    host.start()
    const before = sent.length
    host.stop()
    const goodbyes = sent
      .slice(before)
      .flatMap((bytes) => decodeDnsMessage(bytes).answers)
      .filter((record) => record.ttl === 0)
    expect(goodbyes.length).toBeGreaterThan(0)
    expect(discovery.isAdvertising).toBe(false)
    expect(closedPorts).toEqual([41_237])
    expect(host.isServing).toBe(false)
  })

  it('refuses a connection when no session is open, without reading it', async () => {
    const { host } = makeHost()
    const connection = new FakeConnection([{ ok: true, bytes: head('/sync/session/manifest') }])
    expect(await host.accept(connection)).toBe('refused_capacity')
    expect(connection.closed).toBe(true)
    expect(connection.written).toEqual([])
  })

  it('serves an open session through the listener, proof and all', async () => {
    const { host } = makeHost()
    host.start()
    const ok = new FakeConnection([{ ok: true, bytes: head('/sync/session/manifest') }])
    expect(await host.accept(ok)).toBe('answered')
    const wrong = new FakeConnection([{ ok: true, bytes: head('/sync/session/manifest', 'nope') }])
    expect(await host.accept(wrong)).toBe('refused_proof')
    expect(wrong.written).toEqual([])
  })

  it('stops cleanly even when it never started', () => {
    const { host, closedPorts } = makeHost()
    host.stop()
    expect(closedPorts).toEqual([])
    expect(host.session).toBeNull()
  })

  it('advertises under the same service type the listener serves', () => {
    const { host, sent } = makeHost()
    host.start()
    const ptrs = sent
      .flatMap((bytes) => decodeDnsMessage(bytes).answers)
      .filter((r) => r.data.type === 'PTR')
    expect(ptrs[0]?.name).toBe(SERVICE_TYPE)
  })
})
