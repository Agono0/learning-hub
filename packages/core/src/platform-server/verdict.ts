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
  READINESS_PATH,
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

/**
 * The two probes that answer without a token: GET /healthz (`{"ok":true}`) and GET /readyz
 * (`{"ok":true|false}` with the status as the answer). Both bodies carry nothing but `ok`, which is
 * what makes them safe to open; a probe that needed a token could not tell a load balancer anything.
 */
export function isLivenessProbe(request: Pick<GuardRequestLike, 'method' | 'url'>): boolean {
  if (request.method !== 'GET') return false
  const path = (request.url ?? '').split(/[?#]/)[0]
  return path === LIVENESS_PATH || path === READINESS_PATH
}

/**
 * True when an Origin names the same host and port as the request's Host.
 *
 * Copied from the middleware rather than reasoned about, because the two
 * readings differ: `apps/server/src/guard.ts` accepts only `http:` origins, and
 * only ones with no userinfo, no path, no query and no hash, then compares the
 * host and the port with 80 as the default. An `https://hub.test` origin against
 * a Host of `hub.test:443` is therefore NOT same-origin to the server, and a
 * caller that needs it must allow-list the origin. This port used to accept
 * https and to ignore a path, which made it looser than the enforcement; the
 * differential run against the middleware is what caught it.
 */
export function sameOrigin(origin: string, host: { hostname: string; port: string }): boolean {
  let url: URL
  try {
    url = new URL(origin)
  } catch {
    return false
  }
  if (
    url.protocol !== 'http:' ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    return false
  }
  return (
    url.hostname.replace(/\.$/, '').toLowerCase() === host.hostname &&
    (url.port || '80') === (host.port || '80')
  )
}

/**
 * Decide one request.
 *
 * Order, and why:
 * 1. Host first (421): a rebinding page must be refused before anything else
 *    is looked at, and the answer does not depend on any other header.
 * 2. Probes (allow): GET /healthz and GET /readyz carry no data beyond `ok`, so
 *    Origin and token are moot. The Host check above still applied.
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
