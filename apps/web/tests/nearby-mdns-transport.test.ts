/**
 * The Node mDNS transport (spec 26 DISC-001, DISC-009).
 *
 * The socket is injected, so this checks the contract the controller depends on without opening a
 * multicast socket: the group and port a send goes to, that an arriving packet reaches the
 * controller, that a failure is reported instead of thrown, and that closing leaves the group.
 */
import { EventEmitter } from 'node:events'
import { describe, expect, it } from 'vitest'
import { MDNS_GROUP, MDNS_PORT, createMdnsTransport } from '@/server/nearby/mdns-transport'

class FakeSocket extends EventEmitter {
  boundPort: number | null = null
  joined: string[] = []
  left: string[] = []
  sent: { bytes: Uint8Array; port: number; address: string }[] = []
  closed = false

  bind(port: number, onBound: () => void): void {
    this.boundPort = port
    // A real socket binds on the next tick, which is why an early error can beat it.
    queueMicrotask(onBound)
  }

  addMembership(group: string): void {
    this.joined.push(group)
  }

  dropMembership(group: string): void {
    this.left.push(group)
  }

  address(): { port: number } {
    return { port: this.boundPort ?? 0 }
  }

  send(bytes: Uint8Array, port: number, address: string, cb?: (error?: Error) => void): void {
    this.sent.push({ bytes, port, address })
    cb?.()
  }

  close(): void {
    this.closed = true
  }
}

function build() {
  const socket = new FakeSocket()
  const received: Uint8Array[] = []
  const errors: string[] = []
  const transport = createMdnsTransport({
    onMessage: (bytes) => received.push(bytes),
    onError: (message) => errors.push(message),
    createSocketImpl: () => socket as never,
  })
  return { socket, received, errors, transport }
}

describe('the mDNS transport', () => {
  it('binds the mDNS port and joins the group before it is ready', async () => {
    const { socket, transport } = build()
    await transport.ready
    expect(socket.boundPort).toBe(MDNS_PORT)
    expect(socket.joined).toEqual([MDNS_GROUP])
    expect(transport.boundPort).toBe(MDNS_PORT)
  })

  it('sends every packet to the group, whatever the caller asked for', async () => {
    const { socket, transport } = build()
    await transport.ready
    const bytes = new Uint8Array([1, 2, 3])
    transport.send(bytes, { multicast: true })
    transport.send(bytes, { multicast: false })
    expect(socket.sent).toHaveLength(2)
    for (const sent of socket.sent) {
      expect(sent.address).toBe(MDNS_GROUP)
      expect(sent.port).toBe(MDNS_PORT)
      expect(sent.bytes).toBe(bytes)
    }
  })

  it('hands an arriving packet to the controller', async () => {
    const { socket, received, transport } = build()
    await transport.ready
    socket.emit('message', Buffer.from([9, 8, 7]))
    expect(received).toHaveLength(1)
    expect(Array.from(received[0] ?? [])).toEqual([9, 8, 7])
  })

  it('reports a socket error instead of throwing into the request', async () => {
    const { socket, errors, transport } = build()
    socket.emit('error', new Error('no multicast route'))
    await expect(transport.ready).rejects.toThrow('no multicast route')
    expect(errors).toEqual(['no multicast route'])
  })

  it('leaves the group and closes the socket once', async () => {
    const { socket, transport } = build()
    await transport.ready
    transport.close()
    transport.close()
    expect(socket.left).toEqual([MDNS_GROUP])
    expect(socket.closed).toBe(true)
  })

  it('sends nothing after it is closed', async () => {
    const { socket, transport } = build()
    await transport.ready
    transport.close()
    transport.send(new Uint8Array([1]), { multicast: true })
    expect(socket.sent).toHaveLength(0)
  })
})
