/**
 * Connect-time address pinning for outbound fetches on Node (Next server and any Node host).
 *
 * `createPinnedNodeFetch()` returns a fetch-shaped function built on `node:http(s).request`.
 * The hostname is resolved by OUR lookup, every returned address is checked, and the socket is
 * opened to that exact validated address. The URL's original hostname stays in the Host header,
 * TLS SNI and certificate verification, so HTTPS validates against the name, not the IP.
 * If any answer is private, loopback or link-local the request is refused (never a partial
 * fallback), and there is no fallback to the global fetch on refusal or error.
 *
 * Two entry points, same resolver and same refusal: `createPinnedNodeFetch()` for GET/HEAD reads,
 * and `createPinnedNodePost()` for deliveries that carry a body (webhook and site-event sends).
 *
 * Semantics that differ from global fetch (on purpose, documented here):
 * - Redirects are never followed; the 3xx response is returned (callers re-validate each hop).
 * - Compressed bodies (gzip, deflate, br) are decompressed as a stream so the caller's byte cap
 *   applies to the DECOMPRESSED size. `accept-encoding` defaults to identity.
 * - `init.signal` destroys the socket; the body is a web ReadableStream, cancel destroys it.
 * - `agent: false`: no keep-alive pooling, so every request resolves and validates afresh.
 * - Only GET and HEAD without a body are supported.
 *
 * Node only. This file is imported from a Node-only entry (src/instrumentation.ts), never from
 * handler code, so it is not part of the browser or native worker bundles.
 */
import dns from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import net from 'node:net'
import { Readable } from 'node:stream'
import zlib from 'node:zlib'
import {
  SHARE_LOOPBACK_INIT,
  isLoopbackLiteral,
  shareLoopbackDevGate,
} from '../share-channels/host-policy'
function ipv4Private(host: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host)
  if (!m) return false
  const [a, b, c] = [Number(m[1]), Number(m[2]), Number(m[3])]
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0 && c === 0) || // IETF protocol assignments 192.0.0.0/24, IANA registry
    (a === 192 && b === 0 && c === 2) || // documentation TEST-NET-1 192.0.2.0/24, IANA registry
    (a === 198 && (b === 18 || b === 19)) || // benchmarking, RFC 2544
    (a === 198 && b === 51 && c === 100) || // documentation
    (a === 203 && b === 0 && c === 113) || // documentation
    a >= 224
  )
}

/**
 * Parse an IPv6 literal into eight 16-bit groups. Handles `::` compression and a trailing dotted
 * IPv4 part. Returns null for anything that is not a well-formed literal.
 */
function ipv6Groups(h: string): number[] | null {
  let text = h
  const dotted = /^(.*:)(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/.exec(text)
  if (dotted) {
    const parts = dotted[2]!.split('.').map(Number)
    if (parts.some((n) => n > 255)) return null
    text = `${dotted[1]}${((parts[0]! << 8) | parts[1]!).toString(16)}:${((parts[2]! << 8) | parts[3]!).toString(16)}`
  }
  const halves = text.split('::')
  if (halves.length > 2) return null
  const read = (part: string): number[] | null => {
    if (part === '') return []
    const out: number[] = []
    for (const g of part.split(':')) {
      if (!/^[0-9a-f]{1,4}$/.test(g)) return null
      out.push(parseInt(g, 16))
    }
    return out
  }
  const head = read(halves[0]!)
  const tail = halves.length === 2 ? read(halves[1]!) : []
  if (!head || !tail) return null
  if (halves.length === 1) return head.length === 8 ? head : null
  const fill = 8 - head.length - tail.length
  if (fill < 1) return null
  return [...head, ...new Array<number>(fill).fill(0), ...tail]
}

const v4From = (hi: number, lo: number) => `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`

function ipv6Private(host: string): boolean {
  const h = host.replace(/^\[|\]$/g, '').toLowerCase()
  if (!h.includes(':')) return false
  const g = ipv6Groups(h)
  // A literal we cannot parse is not one we can vouch for.
  if (!g) return true
  const zeros = (from: number, to: number) => g.slice(from, to).every((n) => n === 0)
  // ::/96 holds :: (unspecified), ::1 (loopback) and the deprecated IPv4-compatible form.
  if (zeros(0, 6)) return true
  // ::ffff:a.b.c.d (IPv4-mapped) and ::ffff:0:a.b.c.d (IPv4-translated).
  if (zeros(0, 5) && g[5] === 0xffff) return ipv4Private(v4From(g[6]!, g[7]!))
  if (zeros(0, 4) && g[4] === 0xffff && g[5] === 0) return ipv4Private(v4From(g[6]!, g[7]!))
  // NAT64 well-known prefix 64:ff9b::/96 embeds an IPv4 address; 64:ff9b:1::/48 is local use.
  if (g[0] === 0x64 && g[1] === 0xff9b) {
    if (zeros(2, 6)) return ipv4Private(v4From(g[6]!, g[7]!))
    if (g[2] === 1) return true
  }
  // 6to4 2002::/16 embeds the IPv4 address in bits 16..47.
  if (g[0] === 0x2002) return ipv4Private(v4From(g[1]!, g[2]!))
  // Teredo 2001::/32 and documentation 2001:db8::/32.
  if (g[0] === 0x2001 && (g[1] === 0 || g[1] === 0xdb8)) return true
  // Unique-local fc00::/7, link-local fe80::/10, deprecated site-local fec0::/10, multicast ff00::/8.
  if ((g[0]! & 0xfe00) === 0xfc00) return true
  if ((g[0]! & 0xffc0) === 0xfe80 || (g[0]! & 0xffc0) === 0xfec0) return true
  if ((g[0]! & 0xff00) === 0xff00) return true
  return false
}

/** True when a literal IP address (as returned by DNS or a URL) is private, loopback or link-local. */
function isPrivateAddress(address: string): boolean {
  const a = address.replace(/^\[|\]$/g, '').toLowerCase()
  return ipv4Private(a) || ipv6Private(a)
}

export type ResolveFn = (hostname: string) => Promise<{ address: string; family: number }[]>

export interface PinnedFetchOptions {
  /** Injected for tests; defaults to the system resolver (all answers). */
  resolve?: ResolveFn
  /** Injected for tests; defaults to refusing private, loopback and link-local addresses. */
  isAllowedAddress?: (address: string) => boolean
  /** Test-only: extra trusted CA (PEM) so a synthetic certificate can be verified. */
  ca?: string
}

export class AddressRefusedError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AddressRefusedError'
  }
}

const defaultResolve: ResolveFn = async (hostname) =>
  dns.promises.lookup(hostname, { all: true, verbatim: true })

export function createPinnedLookup(opts: PinnedFetchOptions = {}) {
  const resolve = opts.resolve ?? defaultResolve
  const allowed = opts.isAllowedAddress ?? ((a: string) => !isPrivateAddress(a))
  return (
    hostname: string,
    options: { all?: boolean; family?: number } | undefined,
    cb: (err: Error | null, address?: unknown, family?: number) => void,
  ): void => {
    resolve(hostname)
      .then((answers) => {
        if (answers.length === 0) throw new AddressRefusedError(`No address found for ${hostname}`)
        const bad = answers.find((a) => !allowed(a.address))
        if (bad) {
          throw new AddressRefusedError('The host resolves to a private or local address')
        }
        if (options?.all) cb(null, answers)
        else cb(null, answers[0]!.address, answers[0]!.family)
      })
      .catch((err: unknown) => cb(err instanceof Error ? err : new Error(String(err))))
  }
}

function headersFrom(init?: RequestInit): Record<string, string> {
  const out: Record<string, string> = {}
  new Headers(init?.headers).forEach((v, k) => {
    out[k] = v
  })
  if (!('accept-encoding' in out)) out['accept-encoding'] = 'identity'
  return out
}

/**
 * Pinned POST transport for deliveries that carry a body (webhook and site-event sends).
 *
 * Same resolver, same per-answer refusal and the same no-fallback rule as
 * {@link createPinnedNodeFetch}: the hostname is resolved by our lookup, every answer is checked,
 * and the socket is opened to the address that was validated. It exists as a separate function
 * because the fetch wrapper deliberately supports GET and HEAD without a body only, and a
 * delivery is a POST with a body.
 *
 * Differences from the fetch wrapper, all deliberate:
 * - any method is accepted, with a string or Uint8Array body;
 * - the response body is drained and discarded, because a delivery only needs the status;
 * - redirects are still never followed: the 3xx response is returned to the caller.
 */
export function createPinnedNodePost(opts: PinnedFetchOptions = {}) {
  const baseAllowed = opts.isAllowedAddress ?? ((a: string) => !isPrivateAddress(a))

  return function pinnedPost(input: string, init?: RequestInit): Promise<Response> {
    const lookup = createPinnedLookup({ ...opts, isAllowedAddress: baseAllowed })
    return new Promise<Response>((resolve, reject) => {
      let url: URL
      try {
        url = new URL(input)
      } catch (err) {
        reject(err)
        return
      }
      if (url.protocol !== 'https:' && url.protocol !== 'http:') {
        reject(new TypeError(`unsupported protocol ${url.protocol}`))
        return
      }
      const host = url.hostname.replace(/^\[|\]$/g, '')
      // IP literals skip DNS, so they never reach `lookup`: check them here.
      if (net.isIP(host) && !baseAllowed(host)) {
        reject(new AddressRefusedError('The host is a private or local address'))
        return
      }
      const signal = init?.signal ?? undefined
      if (signal?.aborted) {
        reject(signal.reason ?? new Error('aborted'))
        return
      }
      const raw = init?.body
      let body: string | Uint8Array | undefined
      if (raw === undefined || raw === null) body = undefined
      else if (typeof raw === 'string') body = raw
      else if (raw instanceof Uint8Array) body = raw
      else {
        reject(new TypeError('pinned post supports a string or Uint8Array body only'))
        return
      }
      const headers = headersFrom(init)
      if (body !== undefined && !('content-length' in headers)) {
        headers['content-length'] = String(
          typeof body === 'string' ? Buffer.byteLength(body) : body.byteLength,
        )
      }
      const method = (init?.method ?? 'POST').toUpperCase()
      const lib = url.protocol === 'https:' ? https : http
      const req = lib.request(
        {
          protocol: url.protocol,
          hostname: host,
          port: url.port || undefined,
          path: `${url.pathname}${url.search}`,
          method,
          headers,
          lookup: lookup as never,
          // No pooled sockets: every send resolves and validates its own address.
          agent: false,
          ...(opts.ca ? { ca: opts.ca } : {}),
          servername: net.isIP(host) ? undefined : host,
        },
        (res) => {
          const responseHeaders = new Headers()
          for (const [k, v] of Object.entries(res.headers)) {
            if (v === undefined) continue
            for (const one of Array.isArray(v) ? v : [v]) responseHeaders.append(k, one)
          }
          // A delivery only needs the status, so the body is drained, never buffered.
          res.resume()
          const response = new Response(null, {
            status: res.statusCode ?? 0,
            statusText: res.statusMessage,
            headers: responseHeaders,
          })
          Object.defineProperty(response, 'url', { value: url.href })
          resolve(response)
        },
      )
      const onAbort = () =>
        req.destroy(signal?.reason instanceof Error ? signal.reason : new Error('aborted'))
      signal?.addEventListener('abort', onAbort, { once: true })
      req.on('error', (err) => {
        signal?.removeEventListener('abort', onAbort)
        reject(err)
      })
      req.on('close', () => signal?.removeEventListener('abort', onAbort))
      if (body !== undefined) req.write(body)
      req.end()
    })
  }
}

export function createPinnedNodeFetch(opts: PinnedFetchOptions = {}) {
  const baseAllowed = opts.isAllowedAddress ?? ((a: string) => !isPrivateAddress(a))

  return function pinnedFetch(input: string, init?: RequestInit): Promise<Response> {
    // Deployment: NODE_ENV may be unset in CLI/MCP/server processes. Never
    // set LH_SHARE_ALLOW_HTTP_LOOPBACK in production, even without NODE_ENV.
    // Share-scoped loopback dev exception. Three independent conditions, and
    // the marker alone authorizes nothing: the request must carry the transport
    // marker, this process must have the operator flag with a non-production
    // NODE_ENV, and the socket address must be exactly 127.0.0.1 or ::1. Every
    // other caller of this pin keeps the default allowance even with the flag
    // set, because it never carries the marker.
    const marked = (init as Record<symbol, unknown> | undefined)?.[SHARE_LOOPBACK_INIT] === true
    const allowLoopback =
      opts.isAllowedAddress === undefined && marked && shareLoopbackDevGate(process.env)
    const allowed = (address: string): boolean =>
      baseAllowed(address) || (allowLoopback && isLoopbackLiteral(address))
    const lookup = createPinnedLookup({ ...opts, isAllowedAddress: allowed })
    return new Promise<Response>((resolve, reject) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      if ((method !== 'GET' && method !== 'HEAD') || init?.body) {
        reject(new TypeError('pinned fetch supports GET and HEAD without a body only'))
        return
      }
      let url: URL
      try {
        url = new URL(input)
      } catch (err) {
        reject(err)
        return
      }
      if (url.protocol !== 'https:' && url.protocol !== 'http:') {
        reject(new TypeError(`unsupported protocol ${url.protocol}`))
        return
      }
      const host = url.hostname.replace(/^\[|\]$/g, '')
      // IP literals skip DNS, so they never reach `lookup`: check them here.
      if (net.isIP(host) && !allowed(host)) {
        reject(new AddressRefusedError('The host is a private or local address'))
        return
      }
      const signal = init?.signal ?? undefined
      if (signal?.aborted) {
        reject(signal.reason ?? new Error('aborted'))
        return
      }
      const lib = url.protocol === 'https:' ? https : http
      const req = lib.request(
        {
          protocol: url.protocol,
          hostname: host,
          port: url.port || undefined,
          path: `${url.pathname}${url.search}`,
          method,
          headers: headersFrom(init),
          lookup: lookup as never,
          // No pooled sockets: every request resolves and validates its own address.
          agent: false,
          ...(opts.ca ? { ca: opts.ca } : {}),
          // Node's default autoSelectFamily path asks lookup for all answers; ours checks all.
          servername: net.isIP(host) ? undefined : host,
        },
        (res) => {
          const enc = String(res.headers['content-encoding'] ?? '').toLowerCase()
          let body: Readable = res
          if (enc === 'gzip' || enc === 'x-gzip') body = res.pipe(zlib.createGunzip())
          else if (enc === 'deflate') body = res.pipe(zlib.createInflate())
          else if (enc === 'br') body = res.pipe(zlib.createBrotliDecompress())
          const headers = new Headers()
          for (const [k, v] of Object.entries(res.headers)) {
            if (v === undefined) continue
            if (enc && (k === 'content-encoding' || k === 'content-length')) continue
            for (const one of Array.isArray(v) ? v : [v]) headers.append(k, one)
          }
          const status = res.statusCode ?? 0
          const nullBody = status === 204 || status === 304 || method === 'HEAD'
          const web = nullBody
            ? null
            : (Readable.toWeb(body) as unknown as ReadableStream<Uint8Array>)
          if (nullBody) res.resume()
          const response = new Response(web, { status, statusText: res.statusMessage, headers })
          Object.defineProperty(response, 'url', { value: url.href })
          resolve(response)
        },
      )
      const onAbort = () =>
        req.destroy(signal?.reason instanceof Error ? signal.reason : new Error('aborted'))
      signal?.addEventListener('abort', onAbort, { once: true })
      req.on('error', (err) => {
        signal?.removeEventListener('abort', onAbort)
        reject(err)
      })
      req.on('close', () => signal?.removeEventListener('abort', onAbort))
      req.end()
    })
  }
}
