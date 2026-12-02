/**
 * The browser guard's decision, as a pure function (spec PLAT-1773).
 *
 * The implementation of record is middleware: it reads Host and Origin off the
 * request, compares them against the names the server serves, checks a bearer
 * token for non-browser clients, and answers 403 or passes through. The threat
 * model is worth restating because every rule below exists for it: the headless
 * server has no login, so a page the user visits could POST to it with a CORS
 * "simple" request (no preflight), and a DNS-rebinding page could point its own
 * hostname at 127.0.0.1 and then read the answer. Browsers always send the real
 * Host, and cross-origin writes carry an Origin, so refusing names and origins
 * the server does not serve closes both routes.
 *
 * Keeping the decision separate from the middleware is what makes it testable:
 * a table of requests in, a verdict out, no sockets and no Express.
 */

export interface GuardRequest {
  method: string
  /** The Host header, as sent. */
  host?: string | undefined
  /** The Origin header, when the browser sent one. */
  origin?: string | undefined
  /** The Authorization header, when the client sent one. */
  authorization?: string | undefined
}

export interface GuardPolicy {
  /** Hostnames the server answers to: loopback names plus any configured ones. */
  allowedHosts: readonly string[]
  /** Origins a browser may call from. Empty means no cross-origin caller is allowed. */
  allowedOrigins: readonly string[]
  /** Bearer token non-browser clients must present. Undefined disables the tier. */
  bearerToken?: string | undefined
  /** Methods that change state, which the origin check applies to. */
  writeMethods?: readonly string[]
}

export type GuardVerdict =
  | { allow: true }
  | {
      allow: false
      status: 403
      reason: 'host-not-allowed' | 'origin-not-allowed' | 'token-required' | 'token-invalid'
      detail: string
    }

const DEFAULT_WRITE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE']

/** Strip the port from a Host or Origin host so `127.0.0.1:3300` matches `127.0.0.1`. */
export function hostnameOf(value: string): string {
  const trimmed = value.trim().toLowerCase()
  if (trimmed.startsWith('[')) {
    const end = trimmed.indexOf(']')
    return end === -1 ? trimmed : trimmed.slice(0, end + 1)
  }
  const colon = trimmed.lastIndexOf(':')
  return colon === -1 ? trimmed : trimmed.slice(0, colon)
}

/** The host part of an Origin header, which is always scheme://host[:port]. */
export function originHostname(origin: string): string | undefined {
  const match = /^[a-z][a-z0-9+.-]*:\/\/([^/]+)/i.exec(origin.trim())
  return match?.[1] ? hostnameOf(match[1]) : undefined
}

function tokenFromHeader(authorization: string | undefined): string | undefined {
  if (!authorization) return undefined
  const match = /^Bearer\s+(.+)$/i.exec(authorization.trim())
  return match?.[1]?.trim()
}

/**
 * Decide one request.
 *
 * Order matters and mirrors the middleware: a Host the server does not serve is
 * refused before anything else, because that is the DNS-rebinding case; then a
 * cross-origin write from an origin that is not allowed; then the bearer tier
 * for clients that are not browsers. A request with no Origin is not a browser
 * cross-origin request, so the origin rule does not apply to it, and the token
 * tier is what stands in its place when one is configured.
 */
export function decideGuard(request: GuardRequest, policy: GuardPolicy): GuardVerdict {
  const writeMethods = policy.writeMethods ?? DEFAULT_WRITE_METHODS
  const allowedHosts = policy.allowedHosts.map((host) => hostnameOf(host))
  const allowedOrigins = policy.allowedOrigins.map((origin) => originHostname(origin) ?? '')

  if (request.host !== undefined && request.host.trim() !== '') {
    const host = hostnameOf(request.host)
    if (!allowedHosts.includes(host)) {
      return {
        allow: false,
        status: 403,
        reason: 'host-not-allowed',
        detail: `Host ${host} is not one this server serves`,
      }
    }
  }

  const isWrite = writeMethods.includes(request.method.toUpperCase())
  if (isWrite && request.origin !== undefined && request.origin.trim() !== '') {
    const origin = originHostname(request.origin)
    if (origin === undefined || !allowedOrigins.includes(origin)) {
      return {
        allow: false,
        status: 403,
        reason: 'origin-not-allowed',
        detail: `Origin ${request.origin} is not allowed to write`,
      }
    }
  }

  // A browser sends no Origin on a same-origin read, so demanding a token there
  // would break the one client the server exists for. Reads that arrive with a
  // served Host and no Origin are therefore treated as same-origin reads, and
  // the token tier covers everything else: any write, and any request that did
  // not name a Host at all. A local process can still read the server without a
  // token; that is the loopback assumption the spec makes, stated here rather
  // than implied.
  const sameOriginRead =
    !isWrite &&
    request.origin === undefined &&
    request.host !== undefined &&
    request.host.trim() !== ''

  if (policy.bearerToken !== undefined && request.origin === undefined && !sameOriginRead) {
    const token = tokenFromHeader(request.authorization)
    if (token === undefined) {
      return {
        allow: false,
        status: 403,
        reason: 'token-required',
        detail: 'this client is not a browser and must present a bearer token',
      }
    }
    if (token !== policy.bearerToken) {
      return {
        allow: false,
        status: 403,
        reason: 'token-invalid',
        detail: 'bearer token did not match',
      }
    }
  }

  return { allow: true }
}

/** The policy a loopback-default server starts with, before any configuration. */
export function defaultGuardPolicy(): GuardPolicy {
  return {
    allowedHosts: ['127.0.0.1', 'localhost', '::1'],
    allowedOrigins: [],
    bearerToken: undefined,
  }
}
