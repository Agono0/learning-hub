/**
 * The server's request-verdict ladder, as a pure function (spec PLAT-1773).
 *
 * `apps/server/src/guard.ts` decides this on an `IncomingMessage`. The order of
 * the checks is the rule, not an implementation detail: a refused host is
 * answered before a missing token, a missing token before a wrong content
 * type, and a cross-site write before an unlisted origin. Reordering them
 * changes which status a client sees and which defence fires first, so the
 * ladder is stated here where it can be read and tested in one place.
 */

import {
  isJsonContentType,
  isHostAllowed,
  LIVENESS_PATH,
  NATIVE_ORIGINS,
  parseHost,
  requiresToken,
  SAFE_METHODS,
  tokenMatches,
  type GuardConfig,
} from './guard'

export interface GuardRequestLike {
  method: string
  /** Request target (path and optional query). Only used to recognise the liveness probe. */
  url?: string | null
  host: string | null
  origin: string | null
  secFetchSite: string | null
  authorization: string | null
  contentType?: string | null
  /** True when the request carries a body (Content-Length above 0 or Transfer-Encoding). */
  hasBody?: boolean
}

export type Verdict = { ok: true } | { ok: false; status: 401 | 403 | 415 | 421; reason: string }

/** The one unauthenticated route: GET /healthz answers `{"ok":true}` and nothing else. */
export function isLivenessProbe(request: Pick<GuardRequestLike, 'method' | 'url'>): boolean {
  return request.method === 'GET' && (request.url ?? '').split(/[?#]/)[0] === LIVENESS_PATH
}

const DEFAULT_PORTS: Record<string, string> = { 'http:': '80', 'https:': '443' }

/**
 * True when an Origin names the same scheme, host and port as the request's
 * Host. A port is compared after filling in the scheme default, so
 * `https://hub.test` matches a Host of `hub.test:443`.
 */
export function sameOrigin(origin: string, host: { hostname: string; port: string }): boolean {
  let url: URL
  try {
    url = new URL(origin)
  } catch {
    return false
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false
  const originPort = url.port || DEFAULT_PORTS[url.protocol] || ''
  const hostPort = host.port || ''
  if (originPort !== hostPort) return false
  return url.hostname.replace(/\.$/, '').toLowerCase() === host.hostname
}

/**
 * Decide one request.
 *
 * Order, and why:
 * 1. Host first (421): a rebinding page must be refused before anything else
 *    is looked at, and the answer does not depend on any other header.
 * 2. Liveness (allow): GET /healthz carries no data, so Origin and token are
 *    moot. The Host check above still applied.
 * 3. Exposed with no token (401 token-not-configured): an Origin header is
 *    text any client can send, so nothing distinguishes a trusted caller from
 *    an attacker. Refuse everything unless the operator opted out.
 * 4. Wrong token (401): a token that is configured must match.
 * 5. Non-JSON body on a write (415): what a cross-site form or text/plain
 *    fetch sends.
 * 6. sec-fetch-site cross-site on a write (403): browsers only, and it holds
 *    even when Origin was stripped.
 * 7. Origin: absent is fine (curl, scripts); `null` is refused; same-origin,
 *    native shell and allow-listed origins pass; an unlisted origin is
 *    refused for writes and allowed for safe methods, because the browser
 *    already hides reads without CORS headers.
 */
export function checkRequest(request: GuardRequestLike, config: GuardConfig): Verdict {
  const host = parseHost(request.host)
  if (!host || !isHostAllowed(host, config)) {
    return { ok: false, status: 421, reason: 'host-not-allowed' }
  }

  if (isLivenessProbe(request)) return { ok: true }

  if (config.exposed && !config.token && !config.allowUnauthenticated) {
    return { ok: false, status: 401, reason: 'token-not-configured' }
  }
  if (requiresToken(config) && !tokenMatches(request.authorization, config.token ?? '')) {
    return { ok: false, status: 401, reason: 'token-required' }
  }

  const safe = SAFE_METHODS.includes(request.method.toUpperCase())

  if (
    !safe &&
    request.hasBody &&
    !config.allowAnyContentType &&
    !isJsonContentType(request.contentType)
  ) {
    return { ok: false, status: 415, reason: 'json-required' }
  }
  if (!safe && request.secFetchSite === 'cross-site') {
    return { ok: false, status: 403, reason: 'cross-site-write' }
  }

  if (request.origin === null) return { ok: true }
  if (request.origin === 'null') return { ok: false, status: 403, reason: 'origin-null' }
  if (sameOrigin(request.origin, host)) return { ok: true }
  if (NATIVE_ORIGINS.includes(request.origin) || config.allowedOrigins.includes(request.origin)) {
    return { ok: true }
  }
  if (request.origin.startsWith('chrome-extension://')) {
    const id = request.origin.slice('chrome-extension://'.length)
    if (config.extensionIds.length === 0 || config.extensionIds.includes(id)) return { ok: true }
  }
  return safe ? { ok: true } : { ok: false, status: 403, reason: 'cross-origin-write' }
}
