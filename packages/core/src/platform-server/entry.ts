/**
 * The headless server's entry surface: what `/health` and `/healthz` answer
 * (spec PLAT-1770).
 *
 * The implementation of record is `apps/server/src/routes/system.ts`. `/health`
 * is liveness plus the resolved database path; `/healthz` is the guard's
 * unauthenticated probe and answers exactly `{"ok":true}` and nothing else,
 * which is why the two payloads are separate functions here rather than one
 * with a flag.
 */

/** Name the server reports about itself. */
export const SERVER_NAME = 'learning-hub-server'

/** Version the server reports about itself. */
export const SERVER_VERSION = '0.1.0'

/** Authenticated liveness route. */
export const HEALTH_PATH = '/health'

export interface HealthPayload {
  ok: true
  name: string
  version: string
  uptimeSeconds: number
  /** The database path this process resolved, so an operator can see which file is open. */
  db: string
}

/**
 * The `/health` body. Uptime is rounded to whole seconds: a fractional uptime
 * reads like a measurement nobody made.
 */
export function healthPayload(input: { uptimeSeconds: number; dbPath: string }): HealthPayload {
  return {
    ok: true,
    name: SERVER_NAME,
    version: SERVER_VERSION,
    uptimeSeconds: Math.round(input.uptimeSeconds),
    db: input.dbPath,
  }
}

/** The `/healthz` body: exactly one key, because it is served without a token. */
export function livenessPayload(): { ok: true } {
  return { ok: true }
}

/** True when a body is exactly the liveness shape, with no extra keys. */
export function isLivenessPayload(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false
  const keys = Object.keys(value as Record<string, unknown>)
  return keys.length === 1 && keys[0] === 'ok' && (value as { ok?: unknown }).ok === true
}

/** The boot log line naming the database file, as the implementation prints it. */
export function bootDbLine(dbPath: string): string {
  return `[server] db: ${dbPath}`
}

/**
 * The warning a widened bind prints when no token is configured. The two forms differ: with the opt-out
 * set and no token the server serves every request and says so; without it the server refuses to start
 * rather than listening and refusing every request with a 401 (#7810), which reads like a client bug.
 * A loopback bind in a single-workspace install starts with no token and never reaches this. A
 * configured token returns null here because it is checked whatever the opt-out says.
 */
export function exposedBindWarning(input: {
  allowUnauthenticated: boolean
  hasToken: boolean
}): string | null {
  if (input.hasToken) return null
  return input.allowUnauthenticated
    ? '[server] WARNING: listening beyond loopback with no LEARNING_HUB_API_TOKEN and ' +
        'LEARNING_HUB_ALLOW_UNAUTHENTICATED set: anyone who can reach this port can read and write your data.'
    : '[server] this bind is reachable beyond loopback and no LEARNING_HUB_API_TOKEN is set: the ' +
        'server refuses to start. Set a token, bind loopback, or set ' +
        'LEARNING_HUB_ALLOW_UNAUTHENTICATED=1 to serve this port with no principal (see docs/api-server.md).'
}
