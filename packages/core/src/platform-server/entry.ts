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
 * The refusal a server with no token prints instead of listening (#7810).
 *
 * The token stopped being optional, so the bind no longer decides anything: loopback and a widened
 * bind both stop at boot, and the reason is the same one. `LEARNING_HUB_ALLOW_UNAUTHENTICATED` used to
 * make a widened bind serve every request with no principal; it no longer changes the outcome, and the
 * message says so rather than leaving an operator to wonder why their escape hatch stopped working.
 * A configured token returns null, because there is nothing to refuse.
 */
export function exposedBindWarning(input: {
  allowUnauthenticated: boolean
  hasToken: boolean
}): string | null {
  if (input.hasToken) return null
  return (
    '[server] refusing to start: LEARNING_HUB_API_TOKEN is not set. This server has no login, so the ' +
    'token is the only thing that identifies a caller; without one every request would reach the ' +
    'database with no principal. Set a token (see docs/api-server.md).' +
    (input.allowUnauthenticated
      ? ' LEARNING_HUB_ALLOW_UNAUTHENTICATED is set and no longer changes that.'
      : '')
  )
}
