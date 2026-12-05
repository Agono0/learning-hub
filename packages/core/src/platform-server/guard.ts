/**
 * The headless server's browser-origin and bearer-token rules (spec PLAT-1773).
 *
 * The implementation of record is `apps/server/src/guard.ts`. It sits on
 * `IncomingMessage`, so the decision logic cannot be exercised without a
 * socket. These are the same decisions as pure functions over plain values.
 *
 * Why the rules exist, from the spec header: the server has no login. A page
 * the user visits can POST to a local server with a CORS "simple" request (no
 * preflight), and a DNS-rebinding page can point its own hostname at
 * 127.0.0.1 and read the data. Browsers always send the real `Host`, so
 * refusing hostnames the server does not serve closes the rebinding route.
 *
 * What this is NOT: an Origin is never proof of identity, and a request with no
 * Origin passes the origin checks. Only the bearer token authenticates a
 * non-browser client, which is why an exposed bind without a token is refused
 * unless the operator opts out.
 */

/** Origins the native shell uses. Always trusted. */
export const NATIVE_ORIGINS: readonly string[] = [
  'tauri://localhost',
  'http://tauri.localhost',
  'https://tauri.localhost',
]

/** Methods that cannot carry a body, so the content-type rule does not apply. */
export const SAFE_METHODS: readonly string[] = ['GET', 'HEAD', 'OPTIONS']

/** Liveness path served without a token: the body is `{"ok":true}` and nothing else. */
export const LIVENESS_PATH = '/healthz'

/**
 * Readiness path served without a token. The body is `{"ok":true|false}` and the status code is the
 * answer, so it names no dependency and carries no version; that is why it may answer unauthenticated
 * (REL-2610) while `/ready`, which reports the checks, may not.
 */
export const READINESS_PATH = '/readyz'

export interface GuardConfig {
  /** Extra hostnames served besides loopback and IP literals. `host:port` also pins the port. */
  allowedHosts: string[]
  /** Exact extra origins (scheme://host[:port]) trusted for cross-origin writes. */
  allowedOrigins: string[]
  /** Accepted extension ids. Empty = any chrome-extension:// origin. */
  extensionIds: string[]
  /** Bearer token. Empty/undefined = no token required. */
  token?: string
  /** True when the server listens beyond loopback (from the bind address, not the env). */
  exposed?: boolean
  /**
   * Opt-out: serve requests that carry no token even when the bind is exposed, instead of refusing
   * every one of them. It is not an exemption from a configured token: `LEARNING_HUB_API_TOKEN` is
   * always checked. Setting both is a contradictory configuration, and the strict reading is the one
   * that cannot leak a server, so the token wins.
   */
  allowUnauthenticated?: boolean
  /** Opt-out: accept any Content-Type on writes. */
  allowAnyContentType?: boolean
}

export interface ParsedHost {
  hostname: string
  port: string
}

function list(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function flag(value: string | undefined): boolean {
  return value === '1' || value?.toLowerCase() === 'true'
}

/** Read the guard settings from the environment. */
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

/** True when a bind address only accepts connections from this machine. */
export function isLoopbackBind(host: string): boolean {
  const h = host
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
  return h === 'localhost' || h === '::1' || h === '127.0.0.1' || /^127\.\d+\.\d+\.\d+$/.test(h)
}

/**
 * Strict Host-header parse: a bare authority only (no userinfo, path, query,
 * list, spaces). Anything else is unparseable and therefore refused.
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

const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/
const IPV6 = /^[0-9a-f:]+$/i

/** An IP literal Host is never a DNS-rebinding vector. */
export function isIpLiteral(hostname: string): boolean {
  const h = hostname.replace(/^\[|\]$/g, '')
  if (IPV4.test(h)) return h.split('.').every((part) => Number(part) <= 255)
  return IPV6.test(h) && h.includes(':')
}

const LOOPBACK_NAMES: readonly string[] = ['localhost', '127.0.0.1', '[::1]']

/**
 * Loopback names, IP literals (LAN use by address) and configured hostnames are
 * served; every other hostname is refused, which is the rebinding defence.
 */
export function isHostAllowed(host: ParsedHost, config: GuardConfig): boolean {
  if (LOOPBACK_NAMES.includes(host.hostname) || isIpLiteral(host.hostname)) return true
  return config.allowedHosts.some((entry) => {
    const want = parseHost(entry)
    return (
      !!want && want.hostname === host.hostname && (want.port === '' || want.port === host.port)
    )
  })
}

/** A write must declare JSON unless the operator opted out. */
export function isJsonContentType(value: string | null | undefined): boolean {
  const type = (value ?? '').split(';')[0]!.trim().toLowerCase()
  return type === 'application/json' || /^application\/[\w.+-]+\+json$/.test(type)
}

/**
 * True when a bearer token is required.
 *
 * A configured token is always checked. `allowUnauthenticated` is not an exemption from it: that
 * opt-out answers the refusal an exposed bind with no token gets, which is a different rule. The
 * server enforces it this way and this states the same thing; the flag's name reads wider than it is.
 */
export function requiresToken(config: GuardConfig): boolean {
  return Boolean(config.token)
}

/**
 * Compare a presented bearer token with the configured one.
 *
 * The shape of the header is the middleware's: `Bearer <token>`, one space, no
 * whitespace inside the token, and the scheme matched case-insensitively. That
 * last part is not a nicety - the middleware's pattern is `/^bearer ([^\s]+)$/i`,
 * so a client that sends `bearer` in lower case is served, and a port that
 * demanded a capital B would refuse a request the server accepts.
 *
 * Length is compared first because that cannot be avoided; the bytes are then
 * compared without an early exit, so a wrong token cannot be narrowed one
 * character at a time by timing.
 */
export function tokenMatches(presented: string | null | undefined, expected: string): boolean {
  const match = /^bearer ([^\s]+)$/i.exec(presented ?? '')
  if (!match) return false
  const given = match[1]!
  if (given.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < expected.length; i++) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i)
  return diff === 0
}
