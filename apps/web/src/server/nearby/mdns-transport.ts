/**
 * The Node mDNS packet transport (spec 26 DISC-001, DISC-009).
 *
 * The discovery controller owns every rule and speaks raw DNS packets; this file owns the one
 * thing it cannot: a UDP socket that joins the mDNS group and hands what arrives back to it.
 *
 * Two deliberate choices:
 * - The socket is created only when a scan starts, and closed when it stops, so the app holds no
 *   multicast membership while discovery is off.
 * - Failures are reported, never thrown into a request: a machine with no multicast route, a
 *   blocked port or a sandbox without sockets is a normal state for a web app, and the sheet
 *   should say "could not scan" rather than break.
 */
import { createSocket, type Socket } from 'node:dgram'
import { type DiscoveryPacketTransport } from '@learning-hub/core/discovery/controller'

/** The mDNS multicast group and port (RFC 6762). */
export const MDNS_GROUP = '224.0.0.251'
export const MDNS_PORT = 5353

export interface MdnsTransportOptions {
  /** Called for every packet that arrives from the group. */
  onMessage: (bytes: Uint8Array) => void
  /** Called when the socket cannot bind or join, with a message fit for a log line. */
  onError?: (message: string) => void
  /** Test seam: the socket factory, so the join, the send and the close can be checked offline. */
  createSocketImpl?: (options: { type: 'udp4'; reuseAddr: boolean }) => Socket
}

export interface MdnsTransport extends DiscoveryPacketTransport {
  /** Resolves once the group is joined; rejects with a message when it cannot be. */
  ready: Promise<void>
  /** The port the socket actually bound, or null before it binds. */
  readonly boundPort: number | null
}

/**
 * Opens a UDP socket on the mDNS port and joins the group. `ready` settles exactly once, and a
 * closed transport's `ready` never rejects afterwards.
 */
export function createMdnsTransport(options: MdnsTransportOptions): MdnsTransport {
  const socket = options.createSocketImpl
    ? options.createSocketImpl({ type: 'udp4', reuseAddr: true })
    : createSocket({ type: 'udp4', reuseAddr: true })

  let boundPort: number | null = null
  let closed = false
  let resolveReady: (() => void) | null = null
  let rejectReady: ((error: Error) => void) | null = null
  const ready = new Promise<void>((resolve, reject) => {
    resolveReady = resolve
    rejectReady = reject
  })
  // A rejected `ready` is consumed by the caller that awaits it; this keeps an unawaited one quiet.
  ready.catch(() => undefined)

  const fail = (message: string): void => {
    if (closed) return
    options.onError?.(message)
    // Settling twice is a no-op, so a later socket error cannot reopen a settled promise.
    rejectReady?.(new Error(message))
  }

  socket.on('error', (error: Error) => fail(error.message || 'mDNS socket error'))
  socket.on('message', (message: Buffer) => {
    if (closed) return
    options.onMessage(new Uint8Array(message))
  })

  socket.bind(MDNS_PORT, () => {
    if (closed) return
    try {
      socket.addMembership(MDNS_GROUP)
      boundPort = (socket.address() as { port?: number }).port ?? null
      resolveReady?.()
    } catch (error) {
      fail(error instanceof Error ? error.message : 'could not join the mDNS group')
    }
  })

  return {
    get boundPort() {
      return boundPort
    },
    ready,
    send(bytes: Uint8Array, sendOptions: { multicast: boolean }): void {
      if (closed) return
      // mDNS always goes to the group; `multicast` is kept for the controller's intent and for
      // platforms that will answer unicast later.
      socket.send(bytes, MDNS_PORT, MDNS_GROUP, (error) => {
        if (error) options.onError?.(error.message)
      })
      void sendOptions
    },
    close(): void {
      if (closed) return
      closed = true
      try {
        socket.dropMembership(MDNS_GROUP)
      } catch {
        // Not a member (bind failed, or the socket is already gone): nothing to leave.
      }
      try {
        socket.close()
      } catch {
        // Already closed by the runtime.
      }
    },
  }
}
