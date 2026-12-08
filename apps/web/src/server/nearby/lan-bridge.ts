/**
 * The Node socket bridge for a local sync session (spec 26 LSYN-017, DISC-009 rule 5).
 *
 * `LanSessionServer` holds every rule and no socket; this file is the socket. It binds a port,
 * turns each incoming request into one `LanConnection` (a head read, a body read, a write, a
 * close), and hands it to the listener. The port is the one the OS granted, so the SRV record can
 * carry it (LSYN-017 rule 1).
 *
 * The head is reconstructed from the request line and headers, which is exactly what
 * `parseRequestHead` reads; the body is buffered whole because the listener's chunk cap bounds it.
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import {
  type LanConnection,
  type LanPortBinder,
  type LanResponse,
} from '@learning-hub/core/local-sync/lan-server'

export interface LanBridge {
  /** Pass this to `LanSessionServer.start()`; the port it reports is the real one. */
  binder: LanPortBinder
  port: number | null
  /** Binds on 127.0.0.1 and resolves the granted port. */
  listen(): Promise<number>
  close(): Promise<void>
  /** Connections accepted, for the test and for diagnostics. */
  readonly accepted: number
}

/** The head a `LanConnection` must hand over first: request line, headers, blank line. */
export function buildHead(req: IncomingMessage): Uint8Array {
  const lines = [`${req.method ?? 'GET'} ${req.url ?? '/'} HTTP/1.1`]
  for (const [name, value] of Object.entries(req.headers)) {
    if (value === undefined) continue
    if (Array.isArray(value)) for (const entry of value) lines.push(`${name}: ${entry}`)
    else lines.push(`${name}: ${value}`)
  }
  lines.push('', '')
  return new TextEncoder().encode(lines.join('\r\n'))
}

export function createLanBridge(
  handle: (connection: LanConnection) => Promise<unknown>,
): LanBridge {
  let server: Server | null = null
  let port: number | null = null
  let accepted = 0

  const binder: LanPortBinder = {
    // The socket is already listening when the listener asks, so the granted port is known.
    bind: () => ({ port: port ?? 0 }),
    close: () => {
      if (server) shutdown(server)
      server = null
      port = null
    },
  }

  return {
    binder,
    get port() {
      return port
    },
    get accepted() {
      return accepted
    },
    listen(): Promise<number> {
      return new Promise((resolve, reject) => {
        const created = createServer((req: IncomingMessage, res: ServerResponse) => {
          accepted += 1
          void serve(req, res)
        })
        created.on('error', reject)
        created.listen(0, '127.0.0.1', () => {
          const address = created.address()
          port = typeof address === 'object' && address !== null ? address.port : 0
          server = created
          resolve(port)
        })
      })
    },
    close(): Promise<void> {
      return new Promise((resolve) => {
        const current = server
        server = null
        port = null
        if (!current) return resolve()
        shutdown(current)
        current.close(() => resolve())
      })
    },
  }

  async function serve(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const body = await readAll(req)
    const buffers: Uint8Array[] = [buildHead(req), body]
    const connection: LanConnection = {
      async read(limitBytes: number) {
        const next = buffers.shift()
        if (!next) return { ok: false, reason: 'closed' }
        if (next.length > limitBytes) return { ok: false, reason: 'too_large' }
        return { ok: true, bytes: next }
      },
      async write(response: LanResponse) {
        res.writeHead(response.status, response.headers ?? {})
        res.end(response.body ? Buffer.from(response.body) : undefined)
      },
      async close() {
        if (!res.writableEnded) res.end()
      },
    }
    try {
      await handle(connection)
    } catch (err) {
      // A handler that throws must not drop the socket silently: the peer deserves an answer it
      // can classify, and the connection stays accounted for.
      if (!res.writableEnded) {
        const message = err instanceof Error ? err.message : String(err)
        res.writeHead(500, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ error: 'handler_failed', message }))
      }
    }
  }
}

/** Closes the listener and any keep-alive socket still holding it open. */
function shutdown(server: Server): void {
  server.closeAllConnections?.()
  server.close()
}

function readAll(req: IncomingMessage): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const parts: Buffer[] = []
    req.on('data', (chunk: Buffer) => parts.push(chunk))
    req.on('end', () => resolve(new Uint8Array(Buffer.concat(parts))))
    req.on('error', reject)
  })
}
