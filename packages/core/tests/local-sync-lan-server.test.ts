/** Spec 26 LSYN-017, LSYN-019: the short-lived LAN session listener. */
import { describe, expect, it } from 'vitest'

import {
  LAN_INVITE_TOKEN_HEADER,
  LAN_MAX_CONNECTIONS,
  LAN_MAX_HEAD_BYTES,
  LAN_PORT_REUSE_WINDOW_MS,
  LanSessionServer,
  parseRequestHead,
} from '../src/local-sync/lan-server'
import { constantTimeEqual } from '../src/crypto-sync'
import type { LanConnection, LanReadResult, LanResponse } from '../src/local-sync/lan-server'
import { LAN_SESSION_ID_HEADER, LAN_SESSION_TOKEN_HEADER } from '../src/local-sync/lan-transport'

const sessionId = 'session-1'
const token = 'proof-abc'

function head(path: string, method = 'GET', headers: Record<string, string> = {}): Uint8Array {
  const all = {
    host: '192.168.1.42:41237',
    [LAN_SESSION_ID_HEADER]: sessionId,
    [LAN_SESSION_TOKEN_HEADER]: token,
    ...headers,
  }
  const lines = [`${method} ${path} HTTP/1.1`, ...Object.entries(all).map(([k, v]) => `${k}: ${v}`)]
  return new TextEncoder().encode(`${lines.join('\r\n')}\r\n\r\n`)
}

class FakeConnection implements LanConnection {
  readonly written: LanResponse[] = []
  closed = false
  reads: number[] = []
  private readonly chunks: LanReadResult[]

  constructor(chunks: LanReadResult[]) {
    this.chunks = chunks
  }

  async read(limitBytes: number): Promise<LanReadResult> {
    this.reads.push(limitBytes)
    return this.chunks.shift() ?? { ok: true, bytes: new Uint8Array(0) }
  }

  async write(response: LanResponse): Promise<void> {
    this.written.push(response)
  }

  async close(): Promise<void> {
    this.closed = true
  }
}

function makeServer(overrides: Partial<ConstructorParameters<typeof LanSessionServer>[0]> = {}) {
  let nowMs = 0
  const bound: number[] = []
  const closed: number[] = []
  const server = new LanSessionServer({
    sessionId,
    sessionToken: token,
    handlers: {
      manifest: () => ({ status: 200, body: new TextEncoder().encode('{"manifest":true}') }),
      fetchChunk: (id) => ({ status: 200, body: new TextEncoder().encode(id) }),
      pushChunk: (id, body) => ({
        status: 201,
        body: new TextEncoder().encode(`${id}:${body.length}`),
      }),
      ack: () => ({ status: 204 }),
    },
    binder: {
      bind: () => {
        const port = 41_237
        bound.push(port)
        return { port }
      },
      close: (port) => closed.push(port),
    },
    now: () => nowMs,
    ...overrides,
  })
  return { server, bound, closed, advance: (ms: number) => (nowMs += ms) }
}

describe('lan session listener', () => {
  it('binds port 0 through the bridge and publishes the granted port', () => {
    const { server, bound } = makeServer()
    expect(server.start()).toBe(41_237)
    expect(bound).toEqual([41_237])
    expect(server.isOpen).toBe(true)
  })

  it('closes a connection with the wrong proof and writes no body', async () => {
    const { server } = makeServer()
    server.start()
    const connection = new FakeConnection([
      {
        ok: true,
        bytes: head('/sync/session/manifest', 'GET', { [LAN_SESSION_TOKEN_HEADER]: 'wrong' }),
      },
    ])
    expect(await server.handleConnection(connection)).toBe('refused_proof')
    expect(connection.written).toEqual([])
    expect(connection.closed).toBe(true)
  })

  it('closes a connection that presents the right token for another session', async () => {
    const { server } = makeServer()
    server.start()
    const connection = new FakeConnection([
      {
        ok: true,
        bytes: head('/sync/session/manifest', 'GET', { [LAN_SESSION_ID_HEADER]: 'other' }),
      },
    ])
    expect(await server.handleConnection(connection)).toBe('refused_proof')
    expect(connection.written).toEqual([])
  })

  it('closes a slow or oversized head without a response', async () => {
    const { server } = makeServer()
    server.start()
    const slow = new FakeConnection([{ ok: false, reason: 'deadline' }])
    expect(await server.handleConnection(slow)).toBe('refused_head')
    expect(slow.written).toEqual([])
    const oversized = new FakeConnection([{ ok: false, reason: 'too_large' }])
    expect(await server.handleConnection(oversized)).toBe('refused_head')
    expect(oversized.written).toEqual([])
  })

  it('bounds the head read at 8 KB and the body at the chunk cap', async () => {
    const { server } = makeServer()
    server.start()
    const connection = new FakeConnection([
      { ok: true, bytes: head('/sync/ack', 'POST', { 'content-length': '4' }) },
      { ok: true, bytes: new TextEncoder().encode('done') },
    ])
    await server.handleConnection(connection)
    expect(connection.reads[0]).toBe(LAN_MAX_HEAD_BYTES)
    expect(connection.reads[1]).toBe(4)
  })

  it('refuses a declared body larger than the chunk cap', async () => {
    const { server } = makeServer()
    server.start()
    const connection = new FakeConnection([
      {
        ok: true,
        bytes: head('/sync/ack', 'POST', { 'content-length': String(10 * 1024 * 1024) }),
      },
    ])
    expect(await server.handleConnection(connection)).toBe('refused_head')
    expect(connection.written).toEqual([])
  })

  it('answers the session routes and nothing else', async () => {
    const { server } = makeServer()
    server.start()
    const manifest = new FakeConnection([{ ok: true, bytes: head('/sync/session/manifest') }])
    expect(await server.handleConnection(manifest)).toBe('answered')
    expect(manifest.written[0]?.status).toBe(200)

    const chunk = new FakeConnection([{ ok: true, bytes: head('/sync/chunks/chunk-9') }])
    expect(await server.handleConnection(chunk)).toBe('answered')
    expect(new TextDecoder().decode(chunk.written[0]?.body)).toBe('chunk-9')

    const unknown = new FakeConnection([{ ok: true, bytes: head('/admin') }])
    expect(await server.handleConnection(unknown)).toBe('not_found')
    expect(unknown.written[0]?.status).toBe(404)
  })

  it('holds at most 16 connections and refuses the seventeenth without a body', async () => {
    const { server } = makeServer()
    server.start()
    const pending: Promise<unknown>[] = []
    for (let index = 0; index < LAN_MAX_CONNECTIONS; index += 1) {
      const connection = new FakeConnection([])
      // A read that never settles keeps the slot, exactly like a client that stalls mid-head.
      connection.read = () => new Promise<LanReadResult>(() => {})
      pending.push(server.handleConnection(connection))
    }
    expect(server.activeConnections).toBe(LAN_MAX_CONNECTIONS)
    const overflow = new FakeConnection([{ ok: true, bytes: head('/sync/session/manifest') }])
    expect(await server.handleConnection(overflow)).toBe('refused_capacity')
    expect(overflow.written).toEqual([])
    expect(overflow.closed).toBe(true)
    expect(pending).toHaveLength(LAN_MAX_CONNECTIONS)
  })

  it('serves a hosted channel manifest and refuses an invite-only one without the token', async () => {
    const hosted = [
      { channelId: 'open', manifest: () => ({ status: 200 }) },
      { channelId: 'closed', inviteToken: 'secret', manifest: () => ({ status: 200 }) },
    ]
    const { server } = makeServer({ hostedChannels: () => hosted })
    server.start()

    const open = new FakeConnection([{ ok: true, bytes: head('/share/channels/open/manifest') }])
    expect(await server.handleConnection(open)).toBe('answered')
    expect(open.written[0]?.status).toBe(200)

    const refused = new FakeConnection([
      { ok: true, bytes: head('/share/channels/closed/manifest') },
    ])
    expect(await server.handleConnection(refused)).toBe('answered')
    expect(refused.written[0]?.status).toBe(401)

    const allowed = new FakeConnection([
      {
        ok: true,
        bytes: head('/share/channels/closed/manifest', 'GET', {
          [LAN_INVITE_TOKEN_HEADER]: 'secret',
        }),
      },
    ])
    expect(await server.handleConnection(allowed)).toBe('answered')
    expect(allowed.written[0]?.status).toBe(200)
  })

  it('serves nothing when the user hosts no channels', async () => {
    const { server } = makeServer({ hostedChannels: () => [] })
    server.start()
    const connection = new FakeConnection([
      { ok: true, bytes: head('/share/channels/anything/manifest') },
    ])
    expect(await server.handleConnection(connection)).toBe('answered')
    expect(connection.written[0]?.status).toBe(404)
  })

  it('closes the listener at session end and keeps the port out of circulation for a minute', () => {
    const { server, closed, advance } = makeServer()
    server.start()
    server.stop()
    expect(closed).toEqual([41_237])
    expect(server.isOpen).toBe(false)
    expect(server.canReusePort(41_237)).toBe(false)
    advance(LAN_PORT_REUSE_WINDOW_MS)
    expect(server.canReusePort(41_237)).toBe(true)
  })

  it('compares proofs in constant time and parses a head strictly', () => {
    expect(constantTimeEqual('abc', 'abc')).toBe(true)
    expect(constantTimeEqual('abc', 'abd')).toBe(false)
    expect(constantTimeEqual('abc', 'ab')).toBe(false)
    expect(
      parseRequestHead(new TextEncoder().encode('GET /sync/ack HTTP/1.1\r\nhost: x\r\n\r\n')),
    ).toMatchObject({
      method: 'GET',
      path: '/sync/ack',
    })
    expect(parseRequestHead(new TextEncoder().encode('not a request'))).toBeNull()
  })
})
