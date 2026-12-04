/**
 * Worker side of the LAN listener relay (see protocol.ts).
 *
 * The shell owns the socket and the engine lives here, so this file is only a pipe: it turns the
 * main thread's `lan-open` frames into `LanConnection`s whose read, write and close become frames
 * back. It decides nothing about sessions: admission is `SessionAdmission` (started by the route),
 * and the rules are `LanSessionServer`. A connection that arrives while no hosted session is
 * listening is closed at once.
 */
import type {
  LanConnection,
  LanPortBinder,
  LanReadResult,
  LanResponse,
} from '@learning-hub/core/local-sync/lan-server'
import type { HubLanFromWorker, HubLanToWorker } from './protocol'

type Post = (message: HubLanFromWorker, transfer?: Transferable[]) => void

/** The same shape the Next server's node:http bridge has, so the route holds one contract. */
export interface RelayedLanBridge {
  binder: LanPortBinder
  readonly port: number | null
  readonly accepted: number
  listen(): Promise<number>
  close(): Promise<void>
}

export interface LanRelay {
  /** Feed every lan-open and lan-result frame from the main thread here. */
  handle(message: HubLanToWorker): void
  /** A bridge for one hosted session. Only one can listen at a time: the shell has one socket. */
  createBridge(handle: (connection: LanConnection) => Promise<unknown>): RelayedLanBridge
}

export function createLanRelay(post: Post): LanRelay {
  let nextRid = 1
  const pending = new Map<
    number,
    { resolve: (m: Extract<HubLanToWorker, { type: 'lan-result' }>) => void }
  >()
  let active: ((connection: LanConnection) => Promise<unknown>) | null = null
  let accepted = 0

  function request<T extends HubLanFromWorker & { rid: number }>(
    build: (rid: number) => T,
    transfer: Transferable[] = [],
  ): Promise<Extract<HubLanToWorker, { type: 'lan-result' }>> {
    const rid = nextRid++
    return new Promise((resolve) => {
      pending.set(rid, { resolve })
      post(build(rid), transfer)
    })
  }

  /** One native read. The shell may answer with less than asked, or with nothing. */
  async function nativeRead(
    id: number,
    limitBytes: number,
    deadlineMs: number,
  ): Promise<Uint8Array | 'deadline' | 'closed'> {
    const started = Date.now()
    const result = await request((rid) => ({ type: 'lan-read', rid, id, limitBytes, deadlineMs }))
    if (!result.ok) return result.message === 'deadline' ? 'deadline' : 'closed'
    if (!result.bytes || result.bytes.byteLength === 0) {
      return Date.now() - started >= deadlineMs ? 'deadline' : 'closed'
    }
    return new Uint8Array(result.bytes)
  }

  function headEnd(bytes: Uint8Array): number {
    for (let i = 0; i + 3 < bytes.length; i += 1) {
      if (bytes[i] === 13 && bytes[i + 1] === 10 && bytes[i + 2] === 13 && bytes[i + 3] === 10) {
        return i + 4
      }
    }
    return -1
  }

  function concat(a: Uint8Array, b: Uint8Array): Uint8Array {
    const out = new Uint8Array(a.length + b.length)
    out.set(a, 0)
    out.set(b, a.length)
    return out
  }

  /**
   * The engine reads a head and then, separately, the body it declares. The shell may hand both
   * back in one read, and caps what one read returns, so this keeps what was read but not yet
   * asked for and tops it up: the first read returns exactly the head, a later read exactly the
   * requested length.
   */
  function connectionFor(id: number): LanConnection {
    let closed = false
    let held: Uint8Array = new Uint8Array(0)
    let headSent = false
    return {
      async read(limitBytes: number, deadlineMs: number): Promise<LanReadResult> {
        if (closed) return { ok: false, reason: 'closed' }
        const until = Date.now() + deadlineMs
        const left = () => Math.max(1, until - Date.now())
        if (!headSent) {
          let end = headEnd(held)
          while (end < 0) {
            if (held.length > limitBytes) return { ok: false, reason: 'too_large' }
            const next = await nativeRead(id, limitBytes, left())
            if (typeof next === 'string') return { ok: false, reason: next }
            held = concat(held, next)
            end = headEnd(held)
          }
          if (end > limitBytes) return { ok: false, reason: 'too_large' }
          headSent = true
          const head = held.slice(0, end)
          held = held.slice(end)
          return { ok: true, bytes: head }
        }
        while (held.length < limitBytes) {
          const next = await nativeRead(id, limitBytes - held.length, left())
          if (typeof next === 'string') return { ok: false, reason: next }
          held = concat(held, next)
        }
        const body = held.slice(0, limitBytes)
        held = held.slice(limitBytes)
        return { ok: true, bytes: body }
      },
      async write(response: LanResponse): Promise<void> {
        const copy = new Uint8Array(response.body ?? new Uint8Array()).buffer as ArrayBuffer
        const result = await request(
          (rid) => ({
            type: 'lan-write',
            rid,
            id,
            status: response.status,
            headers: response.headers ?? {},
            body: copy,
          }),
          [copy],
        )
        if (!result.ok) throw new Error(result.message ?? 'lan write failed')
      },
      async close(): Promise<void> {
        if (closed) return
        closed = true
        post({ type: 'lan-close', id })
      },
    }
  }

  function handle(message: HubLanToWorker): void {
    if (message.type === 'lan-result') {
      const entry = pending.get(message.rid)
      if (!entry) return
      pending.delete(message.rid)
      entry.resolve(message)
      return
    }
    // lan-open: hand it to the hosted session that is listening, or refuse it.
    const handler = active
    if (!handler) {
      post({ type: 'lan-close', id: message.id })
      return
    }
    accepted += 1
    const connection = connectionFor(message.id)
    void handler(connection).catch(() => connection.close())
  }

  function createBridge(
    handler: (connection: LanConnection) => Promise<unknown>,
  ): RelayedLanBridge {
    let port: number | null = null
    const binder: LanPortBinder = {
      // The shell is already listening when the engine asks, so the granted port is known.
      bind: () => ({ port: port ?? 0 }),
      close: () => {
        void bridge.close()
      },
    }
    const bridge: RelayedLanBridge = {
      binder,
      get port() {
        return port
      },
      get accepted() {
        return accepted
      },
      async listen(): Promise<number> {
        if (active) throw new Error('the shell already has a hosted session listening')
        // Armed before the answer: a peer can connect the moment the socket is bound.
        active = handler
        const result = await request((rid) => ({ type: 'lan-listen', rid }))
        if (!result.ok || typeof result.port !== 'number') {
          active = null
          throw new Error(result.message ?? 'the shell could not open a listener')
        }
        port = result.port
        return port
      },
      async close(): Promise<void> {
        if (active === handler) active = null
        if (port === null) return
        port = null
        post({ type: 'lan-stop' })
      },
    }
    return bridge
  }

  return { handle, createBridge }
}
