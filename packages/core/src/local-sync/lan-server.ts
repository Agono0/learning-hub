/**
 * The short-lived LAN session listener (spec 26-local-sync LSYN-017, LSYN-019).
 *
 * The host side of one paired local sync session. `lan-transport.ts` is the client; this is the
 * listener it talks to, with the same endpoint shapes. The socket lives in the platform bridge
 * behind `LanConnection`, so every rule below is testable without a network.
 *
 * Rules encoded here, mirroring the loopback hardening in `apps/native/src-tauri/src/loopback_http.rs`:
 * - The listener asks the bridge to bind port 0 and publishes whatever port it was granted; it
 *   never claims a fixed port (LSYN-017 rule 1).
 * - Only the paired peer's session proof is answered; every other connection is closed without a
 *   response body, so a prober learns nothing (LSYN-017 rule 2).
 * - Request heads are bounded to 8 KB and 5 seconds, bodies to the chunk cap, connections to 16,
 *   and the proof comparison is the constant-time one from `crypto-sync` (LSYN-017 rule 3).
 * - Only the sync routes exist: session manifest, chunk fetch, chunk push, ack. Any other path is
 *   a 404 with an empty body (LSYN-017 rule 4).
 * - The session end closes the listener, and the port is not handed out again for 60 seconds
 *   (LSYN-017 rule 5).
 * - Serving a shared channel over LAN still needs the channel's invite token; pairing does not
 *   bypass channel authorization, and only channels the user chose to host are served
 *   (LSYN-019 rules 2 and 3).
 */
import { LAN_CHUNK_CAP_BYTES } from './chunks'
import { constantTimeEqual } from '../crypto-sync'
import { LAN_SESSION_ID_HEADER, LAN_SESSION_TOKEN_HEADER } from './lan-transport'

/** Connection cap for one session listener (LSYN-017 rule 3). */
export const LAN_MAX_CONNECTIONS = 16
/** Request head cap in bytes (LSYN-017 rule 3). */
export const LAN_MAX_HEAD_BYTES = 8 * 1024
/** Read deadline for a head or a body (LSYN-017 rule 3). */
export const LAN_READ_DEADLINE_MS = 5000
/** A closed session's port stays out of circulation this long (LSYN-017 rule 5). */
export const LAN_PORT_REUSE_WINDOW_MS = 60_000
/** Header an invite-only channel requires over LAN as well (LSYN-019 rule 2). */
export const LAN_INVITE_TOKEN_HEADER = 'x-lh-invite-token'

export interface LanResponse {
  status: number
  headers?: Record<string, string>
  body?: Uint8Array
}

export type LanReadFailure = 'too_large' | 'deadline' | 'closed'

export type LanReadResult = { ok: true; bytes: Uint8Array } | { ok: false; reason: LanReadFailure }

/**
 * One accepted connection, as the platform bridge sees it. `read` returns at most `limitBytes`
 * within `deadlineMs`; the listener decides what the limits are, the bridge only enforces them.
 */
export interface LanConnection {
  read(limitBytes: number, deadlineMs: number): Promise<LanReadResult>
  write(response: LanResponse): Promise<void>
  close(): Promise<void>
}

/** Binds the listener. The bridge passes 0 and returns the port the OS granted. */
export interface LanPortBinder {
  bind(requestedPort: number): { port: number }
  close(port: number): void
}

export interface LanRequestHead {
  method: string
  path: string
  headers: Record<string, string>
  /** Bytes after the head, when the bridge read head and body together. */
  body: Uint8Array
}

export type LanOutcome =
  'answered' | 'refused_capacity' | 'refused_head' | 'refused_proof' | 'not_found'

export interface LanSessionHandlers {
  manifest(): Promise<LanResponse> | LanResponse
  fetchChunk(chunkId: string): Promise<LanResponse> | LanResponse
  pushChunk(chunkId: string, body: Uint8Array): Promise<LanResponse> | LanResponse
  ack(body: Uint8Array): Promise<LanResponse> | LanResponse
}

/** A channel the user chose to host over LAN (LSYN-019 rule 3). */
export interface HostedChannel {
  channelId: string
  /** Required for an invite-only channel; LAN callers must present it (LSYN-019 rule 2). */
  inviteToken?: string
  manifest(): Promise<LanResponse> | LanResponse
}

/** Parses a request head; returns null for anything malformed rather than guessing. */
export function parseRequestHead(bytes: Uint8Array): LanRequestHead | null {
  const text = new TextDecoder().decode(bytes)
  const separator = text.indexOf('\r\n\r\n')
  if (separator < 0) return null
  const lines = text.slice(0, separator).split('\r\n')
  const requestLine = lines[0]
  if (!requestLine) return null
  const [method, target] = requestLine.split(' ')
  if (!method || !target || !target.startsWith('/')) return null
  const headers: Record<string, string> = {}
  for (const line of lines.slice(1)) {
    const colon = line.indexOf(':')
    if (colon <= 0) return null
    headers[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim()
  }
  return {
    method: method.toUpperCase(),
    path: target.split('?')[0] as string,
    headers,
    body: new Uint8Array(0),
  }
}

/**
 * The listener for one session. It holds no socket: `handleConnection` is the whole behavior, so
 * the bridge only has to accept, read, write and close.
 */
export class LanSessionServer {
  private readonly inFlight = new Set<number>()
  private nextConnectionId = 1
  private closedPorts = new Map<number, number>()
  private boundPort: number | null = null
  private usedBinder: LanPortBinder | undefined
  private open = false
  private servedListeners = 0

  constructor(
    private readonly options: {
      sessionId: string
      /** The per-session proof the client sends (LSYN-017 rule 2). */
      sessionToken: string
      handlers: LanSessionHandlers
      hostedChannels?: () => HostedChannel[]
      binder?: LanPortBinder
      now?: () => number
    },
  ) {}

  get port(): number | null {
    return this.boundPort
  }

  get isOpen(): boolean {
    return this.open
  }

  /** Connections currently holding a slot. */
  get activeConnections(): number {
    return this.inFlight.size
  }

  /** Sessions served on this listener, for the channel UI (LSYN-019 rule 4). */
  get listenersServed(): number {
    return this.servedListeners
  }

  /**
   * Binds port 0 through the bridge and records the granted port (LSYN-017 rule 1). The binder
   * comes from the constructor or from the call, so an owner like `LanSessionHost` can hold the
   * one binder for the whole session.
   */
  start(binder: LanPortBinder | undefined = this.options.binder): number {
    if (!binder) throw new Error('lan listener needs a port binder')
    this.usedBinder = binder
    const granted = binder.bind(0)
    this.boundPort = granted.port
    this.open = true
    return granted.port
  }

  /** Closes the listener and keeps its port out of circulation for a minute (LSYN-017 rule 5). */
  stop(): void {
    if (!this.open) return
    const nowMs = this.options.now?.() ?? Date.now()
    if (this.boundPort !== null) {
      this.usedBinder?.close(this.boundPort)
      this.closedPorts.set(this.boundPort, nowMs)
    }
    this.open = false
    this.boundPort = null
  }

  /** True when a port may be handed out again (LSYN-017 rule 5). */
  canReusePort(port: number): boolean {
    const closedAt = this.closedPorts.get(port)
    if (closedAt === undefined) return true
    const nowMs = this.options.now?.() ?? Date.now()
    return nowMs - closedAt >= LAN_PORT_REUSE_WINDOW_MS
  }

  /** Handles one accepted connection end to end. */
  async handleConnection(connection: LanConnection): Promise<LanOutcome> {
    if (!this.open) {
      await connection.close()
      return 'refused_capacity'
    }
    if (this.inFlight.size >= LAN_MAX_CONNECTIONS) {
      await connection.close()
      return 'refused_capacity'
    }
    const slot = this.nextConnectionId
    this.nextConnectionId += 1
    this.inFlight.add(slot)
    try {
      const headResult = await connection.read(LAN_MAX_HEAD_BYTES, LAN_READ_DEADLINE_MS)
      if (!headResult.ok) {
        await connection.close()
        return 'refused_head'
      }
      const head = parseRequestHead(headResult.bytes)
      if (!head) {
        await connection.close()
        return 'refused_head'
      }
      const presented = head.headers[LAN_SESSION_TOKEN_HEADER] ?? ''
      const presentedSession = head.headers[LAN_SESSION_ID_HEADER] ?? ''
      if (
        !constantTimeEqual(presented, this.options.sessionToken) ||
        presentedSession !== this.options.sessionId
      ) {
        await connection.close()
        return 'refused_proof'
      }
      const body = await this.readBody(connection, head)
      if (body === null) {
        await connection.close()
        return 'refused_head'
      }
      const response = await this.route(head, body)
      if (!response) {
        await connection.write({ status: 404, body: new Uint8Array(0) })
        return 'not_found'
      }
      await connection.write(response)
      return 'answered'
    } finally {
      this.inFlight.delete(slot)
    }
  }

  private async readBody(
    connection: LanConnection,
    head: LanRequestHead,
  ): Promise<Uint8Array | null> {
    const declared = Number.parseInt(head.headers['content-length'] ?? '0', 10)
    if (!Number.isFinite(declared) || declared <= 0) return new Uint8Array(0)
    if (declared > LAN_CHUNK_CAP_BYTES) return null
    const result = await connection.read(declared, LAN_READ_DEADLINE_MS)
    if (!result.ok) return null
    return result.bytes
  }

  private async route(head: LanRequestHead, body: Uint8Array): Promise<LanResponse | null> {
    const { handlers } = this.options
    if (head.method === 'GET' && head.path === '/sync/session/manifest') return handlers.manifest()
    if (head.method === 'GET' && head.path.startsWith('/sync/chunks/')) {
      return handlers.fetchChunk(decodeURIComponent(head.path.slice('/sync/chunks/'.length)))
    }
    if (head.method === 'PUT' && head.path.startsWith('/sync/chunks/')) {
      return handlers.pushChunk(decodeURIComponent(head.path.slice('/sync/chunks/'.length)), body)
    }
    if (head.method === 'POST' && head.path === '/sync/ack') return handlers.ack(body)
    const channelMatch = /^\/share\/channels\/([^/]+)\/manifest$/.exec(head.path)
    if (head.method === 'GET' && channelMatch) {
      return this.serveChannel(decodeURIComponent(channelMatch[1] as string), head)
    }
    return null
  }

  /** LSYN-019: only hosted channels, and an invite-only one still needs its token over LAN. */
  private async serveChannel(channelId: string, head: LanRequestHead): Promise<LanResponse> {
    const hosted = this.options.hostedChannels?.() ?? []
    const channel = hosted.find((candidate) => candidate.channelId === channelId)
    if (!channel) return { status: 404, body: new Uint8Array(0) }
    if (channel.inviteToken !== undefined) {
      const presented = head.headers[LAN_INVITE_TOKEN_HEADER] ?? ''
      if (!constantTimeEqual(presented, channel.inviteToken)) {
        return { status: 401, body: new TextEncoder().encode('{"error":"unauthorized"}') }
      }
    }
    this.servedListeners += 1
    return channel.manifest()
  }
}
