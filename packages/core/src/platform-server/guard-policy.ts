/**
 * The browser guard's decision, modelled on the shipped middleware (spec PLAT-1773).
 *
 * This is a model of `checkRequest` in `apps/server/src/guard.ts` (lines 176-217
 * at the time of writing), not a proposal for it. Where the two disagree, this
 * file is wrong: the middleware is the enforcement, and a policy document that
 * drifts from the enforcement is worse than none. The order of the checks, the
 * status codes and the reason strings below are copied from it deliberately, so a
 * caller can use this to answer "what would the server do with this request"
 * without starting one.
 *
 * The threat model, in the middleware's own terms: the headless server has no
 * login, a page the user visits can POST to it with a CORS "simple" request (no
 * preflight, for example text/plain), and a DNS-rebinding page can re-point its
 * own hostname at 127.0.0.1 and read the data. Browsers always send the real Host
 * and, on cross-origin writes, an Origin, so refusing names and origins the
 * server does not serve closes both routes. A request with no Origin (curl, a
 * script) passes the origin checks, and Origin is never proof of identity: off
 * loopback, no token means no service.
 *
 * One deliberate difference, named: the middleware asks node:net's `isIP` whether
 * a Host is an IP literal; this module answers with the two patterns below,
 * because a policy module that pulls in a socket API is not portable. The
 * patterns cover IPv4 and the colon forms of IPv6. A Host that `isIP` accepts and
 * these do not would be treated here as a hostname needing configuration, which
 * is the stricter reading, not the looser one.
 */

export interface GuardConfig {
  /** Extra hostnames served besides loopback and IP literals. `host:port` also pins the port. */
  allowedHosts: string[]
  /** Exact extra origins (scheme://host[:port]) trusted for cross-origin writes. */
  allowedOrigins: string[]
  /** Accepted extension IDs. Empty = any chrome-extension:// origin. */
  extensionIds: string[]
  /** Bearer token. Empty/undefined = no token required. */
  token?: string
  /** True when the server listens beyond loopback (set from the bind address, not the env). */
  exposed?: boolean
  /** Opt-out: serve every request without a token even when exposed. */
  allowUnauthenticated?: boolean
  /** Opt-out: accept any Content-Type on writes. */
  allowAnyContentType?: boolean
}

export type GuardStatus = 401 | 403 | 415 | 421

export type GuardVerdict = { ok: true } | { ok: false; status: GuardStatus; reason: string }

export interface GuardRequest {
  method: string
  /** Request target (path and optional query). Only used to recognise the liveness probe. */
  url?: string | null
  host: string | null
  origin: string | null
  secFetchSite: string | null
  authorization: string | null
  /** Content-Type header, if any. */
  contentType?: string | null
  /** True when the request carries a body (Content-Length above 0 or Transfer-Encoding). */
  hasBody?: boolean
}

const LOOPBACK_NAMES = new Set(['localhost', '127.0.0.1', '[::1]'])
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/** Origins used by the native shell (Tauri v2 on desktop, Android and iOS). Always trusted. */
export const NATIVE_ORIGINS: readonly string[] = [
  'tauri://localhost',
  'http://tauri.localhost',
  'https://tauri.localhost',
]

/** The one unauthenticated route: GET /healthz answers `{"ok":true}` and nothing else. */
export const LIVENESS_PATH = '/healthz'

function list(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
}

function flag(value: string | undefined): boolean {
  return value === '1' || value?.toLowerCase() === 'true'
}

/** Read the guard settings from the environment, as the middleware does. */
export function readGuardConfig(env: Record<string, string | undefined>): GuardConfig {
  return {
    allowedHosts: [...list(env.LEARNING_HUB_ALLOWED_HOSTS), ...list(env.TAURI_DEV_HOST)],
    allowedOrigins: list(env.LEARNING_HUB_ALLOWED_ORIGINS),
    extensionIds: list(env.LEARNING_HUB_EXTENSION_IDS),
    token: env.LEARNING_HUB_API_TOKEN?.trim() || undefined,
    allowUnauthenticated: flag(env.LEARNING_HUB_ALLOW_UNAUTHENTICATED),
    allowAnyContentType: flag(env.LEARNING_HUB_ALLOW_ANY_CONTENT_TYPE),
  }
}

/** True when the bind address only accepts connections from this machine. */
export function isLoopbackBind(host: string): boolean {
  const normalized = host
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
  return (
    normalized === 'localhost' ||
    normalized === '::1' ||
    normalized === '127.0.0.1' ||
    /^127\.\d+\.\d+\.\d+$/.test(normalized)
  )
}

export interface ParsedHost {
  hostname: string
  port: string
}

/**
 * Strict Host-header parse: a bare authority only, so no userinfo, path, query,
 * list or spaces. Copied from the middleware, including the length ceiling and
 * the trailing-dot strip, because both are load-bearing: a Host that parses here
 * is one a browser could have sent.
 */
export function parseHost(raw: string | null | undefined): ParsedHost | null {
  if (!raw || raw.length > 255 || /[\s,@/\\?#]/.test(raw)) return null
  let url: URL
  try {
    url = new URL(`http://${raw}`)
  } catch {
    return null
  }
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null
  const hostname = url.hostname.replace(/\.$/, '').toLowerCase()
  if (!hostname) return null
  return { hostname, port: url.port }
}

const IPV4 = /^(?:\d{1,3}\.){3}\d{1,3}$/
const IPV6 = /^[0-9a-f:.]+$/i

function isIpLiteral(hostname: string): boolean {
  const bare = hostname.replace(/^\[|\]$/g, '')
  if (IPV4.test(bare)) return bare.split('.').every((octet) => Number(octet) <= 255)
  return bare.includes(':') && IPV6.test(bare)
}

/**
 * DNS rebinding needs a hostname the attacker controls, so an IP literal Host is
 * never a rebinding vector. Loopback names, IP literals (LAN use by address) and
 * configured hostnames are served; a configured entry with a port also pins it.
 */
export function hostAllowed(host: ParsedHost, config: GuardConfig): boolean {
  if (LOOPBACK_NAMES.has(host.hostname) || isIpLiteral(host.hostname)) return true
  return config.allowedHosts.some((entry) => {
    const want = parseHost(entry)
    return (
      !!want && want.hostname === host.hostname && (want.port === '' || want.port === host.port)
    )
  })
}

function sameOrigin(origin: string, host: ParsedHost): boolean {
  let parsed: URL
  try {
    parsed = new URL(origin)
  } catch {
    return false
  }
  if (
    parsed.protocol !== 'http:' ||
    parsed.username ||
    parsed.password ||
    parsed.pathname !== '/' ||
    parsed.search ||
    parsed.hash
  ) {
    return false
  }
  return (
    parsed.hostname.replace(/\.$/, '').toLowerCase() === host.hostname &&
    (parsed.port || '80') === (host.port || '80')
  )
}

/** `application/json` or a `+json` type, with optional parameters (charset). */
export function isJsonContentType(value: string | null | undefined): boolean {
  const type = (value ?? '').split(';')[0]!.trim().toLowerCase()
  return type === 'application/json' || /^application\/[\w.+-]+\+json$/.test(type)
}

/**
 * Constant-time bearer comparison. The middleware uses timingSafeEqual over
 * equal-length buffers; this compares without an early return, which is the same
 * guarantee without importing node:crypto into a portable module.
 */
export function tokenMatches(header: string | null, token: string): boolean {
  const match = /^bearer ([^\s]+)$/i.exec(header ?? '')
  if (!match) return false
  const given = match[1]!
  if (given.length !== token.length) return false
  let diff = 0
  for (let index = 0; index < token.length; index++) {
    diff |= given.charCodeAt(index) ^ token.charCodeAt(index)
  }
  return diff === 0
}

export function isLivenessProbe(request: GuardRequest): boolean {
  return request.method === 'GET' && (request.url ?? '').split(/[?#]/)[0] === LIVENESS_PATH
}

/**
 * Decide one request, in the middleware's order.
 *
 * The order is not incidental. The Host check runs first and answers 421, so a
 * rebinding page is refused before anything it sends is looked at. The liveness
 * probe is exempt from the token because supervisors poll it, but not from the
 * Host check. An exposed bind with no token refuses everything (401
 * token-not-configured) because an Origin header is text any client can write,
 * so nothing distinguishes a trusted caller from an attacker. Then the token, if
 * one is configured, for every request including browsers. Then the write checks:
 * a non-JSON body on a write is what a cross-site form sends (415), and a
 * cross-site fetch is refused even if Origin were stripped (403). Then Origin:
 * absent passes, `null` is refused, same-origin passes, the native shell and
 * configured origins pass, a chrome-extension origin passes when its ID is
 * accepted, and anything else may read but not write.
 */
export function checkRequest(request: GuardRequest, config: GuardConfig): GuardVerdict {
  const host = parseHost(request.host)
  if (!host || !hostAllowed(host, config)) {
    return { ok: false, status: 421, reason: 'host-not-allowed' }
  }

  if (isLivenessProbe(request)) return { ok: true }

  if (config.exposed && !config.token && !config.allowUnauthenticated) {
    return { ok: false, status: 401, reason: 'token-not-configured' }
  }
  if (config.token && !tokenMatches(request.authorization, config.token)) {
    return { ok: false, status: 401, reason: 'token-required' }
  }

  const safe = SAFE_METHODS.has(request.method.toUpperCase())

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
