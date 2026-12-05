/**
 * @file index.ts
 * @description Host and origin guard for the no-login web server (spec 25, PLAT-955).
 *
 * Pure, no I/O. The Node web server has no login, so DNS rebinding and cross-site requests are
 * closed by refusing Host and Origin values the app does not serve (rule 1). Secret routes are
 * never reachable cross-origin by any allowlist or extension (rule 3), including encoded or
 * oddly cased spellings (rule 4). The guard is a browser-side defence only: a request with no
 * Origin is allowed, and nothing here authenticates a local program (rule 6).
 */

/** Exactly these hostnames are loopback; other served names come from the allowlist (rule 1). */
const LOOPBACK = new Set<string>(['localhost', '127.0.0.1', '[::1]'])

/** Routes that return secrets; they never answer a cross-origin caller (rule 3). */
export const SECRET_ROUTE_PREFIXES = ['/api/focus/bridge'] as const

/** Canonicalisation decodes this many times and no further (rule 4). */
export const MAX_DECODE_PASSES = 3

const SAFE_METHODS = new Set<string>(['GET', 'HEAD', 'OPTIONS'])

export interface ParsedHost {
  hostname: string
  port: string
}

/**
 * Parse a Host-style value (`name`, `name:port`, `[::1]:port`) deliberately. Anything that is not a
 * bare authority is rejected: userinfo, paths, queries, whitespace, commas (a folded duplicate
 * header), empty names and ports that are not numbers in range. Parsing goes through `URL` so the
 * port is validated, which a hand-split on the last colon never did (rule 1).
 */
export function parseHostValue(raw: string | null | undefined): ParsedHost | null {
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

export interface GuardConfig {
  /** Additional served hostnames; a `host:port` entry also pins the port (rule 1). */
  allowedHosts: readonly string[]
  /** Exact cross-origin entries, compared as strings (rule 2). */
  allowedOrigins: readonly string[]
  /** Pinned extension ids; empty means any `chrome-extension://` origin on non-secret routes. */
  extensionIds: readonly string[]
}

/** Loopback always passes; allowlist entries match the name and, when given, the port (rule 1). */
export function hostAllowed(host: ParsedHost, config: GuardConfig): boolean {
  if (LOOPBACK.has(host.hostname)) return true
  return config.allowedHosts.some((entry) => {
    const want = parseHostValue(entry)
    if (!want) return false
    return want.hostname === host.hostname && (want.port === '' || want.port === host.port)
  })
}

/**
 * Canonical route form: decoded up to {@link MAX_DECODE_PASSES} times, lower-cased, backslashes read as slashes, duplicate
 * slashes collapsed, dot segments resolved (rule 4).
 */
export function canonicalPath(raw: string): string {
  let path = raw
  for (let pass = 0; pass < MAX_DECODE_PASSES; pass++) {
    let decoded: string
    try {
      decoded = decodeURIComponent(path)
    } catch {
      break
    }
    if (decoded === path) break
    path = decoded
  }
  const segments: string[] = []
  for (const segment of path
    .replace(/\\/g, '/')
    .toLowerCase()
    .replace(/\/{2,}/g, '/')
    .split('/')) {
    if (segment === '' || segment === '.') continue
    if (segment === '..') {
      segments.pop()
      continue
    }
    segments.push(segment)
  }
  return `/${segments.join('/')}`
}

/** A secret route matches its prefix exactly or as a path segment, raw or canonical (rule 4). */
export function isSecretRoute(pathname: string): boolean {
  return SECRET_ROUTE_PREFIXES.some((prefix) => {
    const raw = pathname.toLowerCase()
    const canon = canonicalPath(pathname)
    return (
      raw === prefix ||
      raw.startsWith(`${prefix}/`) ||
      canon === prefix ||
      canon.startsWith(`${prefix}/`)
    )
  })
}

export type GuardVerdict = { ok: true } | { ok: false; status: 403 | 421; reason: string }

export interface GuardRequest {
  method: string
  pathname: string
  /** `http:` or `https:` as the server received it. */
  protocol: string
  host: string | null
  /** Set only by a proxy; validated as a Host, trusted for nothing else (rule 1). */
  forwardedHost: string | null
  origin: string | null
  secFetchSite: string | null
}

/** Same-origin means same scheme, hostname and effective port, and a bare origin (rule 2). */
export function sameOrigin(origin: string, protocol: string, host: ParsedHost): boolean {
  let parsed: URL
  try {
    parsed = new URL(origin)
  } catch {
    return false
  }
  if (
    parsed.username ||
    parsed.password ||
    parsed.pathname !== '/' ||
    parsed.search ||
    parsed.hash
  ) {
    return false
  }
  const originPort = parsed.port || (parsed.protocol === 'https:' ? '443' : '80')
  const hostPort = host.port || (protocol === 'https:' ? '443' : '80')
  return (
    parsed.protocol === protocol &&
    parsed.hostname.replace(/\.$/, '').toLowerCase() === host.hostname &&
    originPort === hostPort
  )
}

/**
 * The verdict for one request. Safe methods still pass the Host checks; a missing Origin is
 * allowed because a local program sends none (rules 5-6).
 */
export function checkRequest(request: GuardRequest, config: GuardConfig): GuardVerdict {
  const host = parseHostValue(request.host)
  if (!host || !hostAllowed(host, config)) {
    return { ok: false, status: 421, reason: 'host-not-allowed' }
  }
  if (request.forwardedHost !== null) {
    const forwarded = parseHostValue(request.forwardedHost)
    if (!forwarded || !hostAllowed(forwarded, config)) {
      return { ok: false, status: 421, reason: 'forwarded-host-not-allowed' }
    }
  }

  const secret = isSecretRoute(request.pathname)
  if (secret && request.secFetchSite !== null) {
    if (request.secFetchSite !== 'same-origin' && request.secFetchSite !== 'none') {
      return { ok: false, status: 403, reason: 'secret-route-cross-site' }
    }
  }

  if (request.origin === null) return { ok: true }
  if (request.origin === 'null') return { ok: false, status: 403, reason: 'origin-null' }
  if (sameOrigin(request.origin, request.protocol, host)) return { ok: true }

  const listed = config.allowedOrigins.includes(request.origin)
  if (secret) {
    return listed ? { ok: true } : { ok: false, status: 403, reason: 'secret-route-origin' }
  }
  if (listed) return { ok: true }

  if (request.origin.startsWith('chrome-extension://')) {
    const id = request.origin.slice('chrome-extension://'.length)
    if (config.extensionIds.length === 0 || config.extensionIds.includes(id)) return { ok: true }
  }

  if (!SAFE_METHODS.has(request.method.toUpperCase())) {
    return { ok: false, status: 403, reason: 'cross-origin-write' }
  }
  return { ok: true }
}

function envList(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
}

/**
 * Read the guard settings from an environment record. `TAURI_DEV_HOST` (native dev on a LAN IP) is
 * served as a host, nothing else. This is the only reader: the Next proxy imports it from here, so
 * the web server cannot run a different rule than the one tested (rule 4).
 */
export function readGuardConfig(env: Readonly<Record<string, string | undefined>>): GuardConfig {
  return {
    allowedHosts: [...envList(env.LEARNING_HUB_ALLOWED_HOSTS), ...envList(env.TAURI_DEV_HOST)],
    allowedOrigins: envList(env.LEARNING_HUB_ALLOWED_ORIGINS),
    extensionIds: envList(env.LEARNING_HUB_EXTENSION_IDS),
  }
}
