/**
 * @file index.ts
 * @description Server origin and bearer guard rules (spec 25, PLAT-1021).
 *
 * Pure, no I/O. The threat model: a page can POST to a local server with a CORS "simple" request and
 * a rebinding page can re-point its hostname at loopback, so refusing unserved Host names and
 * Origins closes both (rule 1). Origin checks are a browser defense and never authentication: a
 * client with no Origin passes them, and only the optional bearer token authenticates non-browser
 * callers (rule 3). Off loopback, no token means no service (rule 4).
 */

/** Origins the native shell uses; always trusted (rule 1). */
export const NATIVE_ORIGINS: readonly string[] = [
  'tauri://localhost',
  'http://tauri.localhost',
  'https://tauri.localhost',
]

/** True when the bind address only accepts connections from this machine (rule 4). */
export function isLoopbackBind(host: string): boolean {
  const h = host
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
  return h === 'localhost' || h === '::1' || h === '127.0.0.1' || /^127\.\d+\.\d+\.\d+$/.test(h)
}

/** A Host header that carries userinfo, a path, a query, a list or spaces is not an authority. */
export function parseHost(
  raw: string | null | undefined,
): { hostname: string; port: string } | null {
  if (!raw || raw.length > 255 || /[\s,@/\\?#]/.test(raw)) return null
  let url: URL
  try {
    url = new URL(`http://${raw}`)
  } catch {
    return null
  }
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null
  const hostname = url.hostname.replace(/\.$/, '').toLowerCase()
  return hostname ? { hostname, port: url.port } : null
}

export type GuardVerdict = 'allow' | 'refuse-host' | 'refuse-origin' | 'refuse-credentials'

/** The ladder, in order: Host, then Origin, then the token, then the content type. */
export function guardVerdict(input: {
  hostOk: boolean
  originOk: boolean
  tokenConfigured: boolean
  tokenOk: boolean
  jsonContentTypeOk: boolean
  safeMethod: boolean
}): GuardVerdict {
  if (!input.hostOk) return 'refuse-host'
  if (!input.originOk) return 'refuse-origin'
  if (input.tokenConfigured && !input.tokenOk) return 'refuse-credentials'
  if (!input.safeMethod && !input.jsonContentTypeOk) return 'refuse-credentials'
  return 'allow'
}

/** A request with no Origin (curl, a script) passes the origin checks (rule 3). */
export function requiresOrigin(): false {
  return false
}

/** Origin is never proof of identity (rule 3, notes). */
export function originProvesIdentity(): false {
  return false
}

/** Off loopback, a tokenless bind is refused by policy (rule 4, acceptance 3). */
export function tokenlessOffLoopbackAllowed(): false {
  return false
}
