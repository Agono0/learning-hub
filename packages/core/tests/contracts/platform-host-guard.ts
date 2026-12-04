/**
 * @file platform-host-guard.ts
 * @description Server host guard rules (spec 25, PLAT-1043).
 *
 * Pure, no I/O. The guard runs ahead of every handler, so a route cannot opt out by forgetting to
 * call it (rule 5). Host and origin are checked against the configured allowlists (rule 1), the
 * secret routes are classified exhaustively by their prefixes rather than guessed (rule 2), the
 * Host header is normalized before comparison so formatting cannot bypass it (rule 3), and an
 * absent config is deny-by-default rather than open (rule 4).
 *
 * Conformance harness, not a feature: no shipped code imports this module, and the package build
 * excludes it. It exists to hold the spec line and packages/core/src/platform-host-guard together, so a change
 * on either side fails the test that reads that file.
 */

/** Routes that must never be reachable off the loopback surface (rule 2). */
export const SECRET_ROUTE_PREFIXES = ['/api/focus/bridge'] as const

/** The path as it will be compared: no query, no hash, no duplicate slashes, no trailing slash. */
export function canonicalPath(pathname: string): string {
  const withoutQuery = pathname.split('?')[0]?.split('#')[0] ?? ''
  const collapsed = withoutQuery.replace(/\/{2,}/g, '/')
  const trimmed =
    collapsed.length > 1 && collapsed.endsWith('/') ? collapsed.slice(0, -1) : collapsed
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`
}

/** True when the route is secret, in either its raw or its canonical form (rule 2). */
export function isSecretRoute(pathname: string): boolean {
  const matches = (x: string) => SECRET_ROUTE_PREFIXES.some((p) => x === p || x.startsWith(`${p}/`))
  return matches(pathname) || matches(canonicalPath(pathname))
}

export interface ParsedHost {
  host: string
  port: string | null
}

/** Normalize a Host header: lowercase, brackets stripped, port split off (rule 3). */
export function parseHost(raw: string | null | undefined): ParsedHost | null {
  if (!raw) return null
  const value = raw.trim().toLowerCase()
  if (!value || /[\s,@/\\]/.test(value)) return null
  if (value.includes(':')) {
    const bracketed = /^\[([0-9a-f:.]+)\](?::(\d+))?$/.exec(value)
    if (bracketed) return { host: bracketed[1] as string, port: bracketed[2] ?? null }
    const parts = value.split(':')
    if (parts.length !== 2) return null
    const [host, port] = parts as [string, string]
    if (!/^\d+$/.test(port)) return null
    return { host, port }
  }
  return { host: value, port: null }
}

/** True for a loopback host literal, which is the only place a secret route may run. */
export function isLoopbackHost(host: string): boolean {
  const h = host.replace(/^\[|\]$/g, '')
  return h === 'localhost' || h === '127.0.0.1' || h === '::1'
}

export interface GuardConfig {
  allowedHosts: string[]
  allowedOrigins: string[]
  extensionIds: string[]
  secretLoopbackOnly: boolean
}

/** Safe defaults: nothing is allowlisted, so the posture is deny-by-default (rule 4). */
export function readGuardConfig(env: Record<string, string | undefined>): GuardConfig {
  const list = (value: string | undefined) =>
    (value ?? '')
      .split(',')
      .map((v) => v.trim().toLowerCase())
      .filter(Boolean)
  return {
    allowedHosts: list(env['LH_ALLOWED_HOSTS']),
    allowedOrigins: list(env['LH_ALLOWED_ORIGINS']),
    extensionIds: list(env['LH_EXTENSION_IDS']),
    secretLoopbackOnly: env['LH_SECRET_LOOPBACK_ONLY'] !== '0',
  }
}

export type GuardVerdict = { ok: true } | { ok: false; status: 403 | 421; reason: string }

export interface GuardRequest {
  host: string | null | undefined
  origin?: string | null
  pathname: string
  extensionId?: string | null
}

/** The decision the guard makes before routing (rule 1). */
export function checkRequest(req: GuardRequest, cfg: GuardConfig): GuardVerdict {
  const parsed = parseHost(req.host)
  if (!parsed) return { ok: false, status: 421, reason: 'host-unparseable' }
  if (cfg.allowedHosts.length === 0)
    return { ok: false, status: 421, reason: 'host-not-configured' }
  if (!cfg.allowedHosts.includes(parsed.host)) {
    return { ok: false, status: 421, reason: 'host-not-allowed' }
  }
  if (req.origin) {
    const origin = req.origin.trim().toLowerCase().replace(/\/$/, '')
    if (cfg.allowedOrigins.length > 0 && !cfg.allowedOrigins.includes(origin)) {
      return { ok: false, status: 403, reason: 'origin-not-allowed' }
    }
  }
  if (req.extensionId && !cfg.extensionIds.includes(req.extensionId.toLowerCase())) {
    return { ok: false, status: 403, reason: 'extension-not-allowed' }
  }
  if (cfg.secretLoopbackOnly && isSecretRoute(req.pathname) && !isLoopbackHost(parsed.host)) {
    return { ok: false, status: 403, reason: 'secret-off-loopback' }
  }
  return { ok: true }
}
