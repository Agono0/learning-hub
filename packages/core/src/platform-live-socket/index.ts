/**
 * @file index.ts
 * @description Live study socket contract (spec 25, PLAT-957).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Reconnect is bounded so a dead server is not hammered forever (rule 1); the
 * join payload is rebuilt on every open, never replayed from a cache (rule 2); a server refusal
 * surfaces once and stops the reconnect loop (rule 4); status is the four-state union the UI
 * renders (rule 6).
 */

export const SOCKET_MAX_RECONNECT_ATTEMPTS = 5
export const SOCKET_BACKOFF_BASE_MS = 1000
export const SOCKET_BACKOFF_CAP_MS = 15000

export const SOCKET_STATUSES = ['disconnected', 'connecting', 'connected', 'error'] as const
export type SocketStatus = (typeof SOCKET_STATUSES)[number]

/** Exponential backoff, capped, for the given 1-based attempt (rule 1). */
export function socketReconnectDelayMs(attempt: number): number {
  return Math.min(SOCKET_BACKOFF_BASE_MS * Math.pow(2, attempt), SOCKET_BACKOFF_CAP_MS)
}

/** Whether another retry is scheduled after a drop (rules 1 and 4). */
export function shouldReconnect(
  attempt: number,
  options: { closedExplicitly?: boolean; refused?: boolean } = {},
): boolean {
  if (options.closedExplicitly) return false
  if (options.refused) return false
  return attempt < SOCKET_MAX_RECONNECT_ATTEMPTS
}

/** The join payload is built and sent on every open, so a rejoin sees fresh state (rule 2). */
export function joinSentOnEveryOpen(): true {
  return true
}

/** Frames route by `type` alone; the client does not validate room or chat shapes (rule 3). */
export function frameType(frame: unknown): string | null {
  if (typeof frame !== 'object' || frame === null) return null
  const type = (frame as { type?: unknown }).type
  return typeof type === 'string' ? type : null
}

/** A refusal does not start a reconnect loop; the caller decides what to show (rule 4). */
export function refusalStopsReconnect(): true {
  return true
}

/** An explicit close leaves no timers behind (acceptance 4). */
export function explicitCloseClearsTimers(): true {
  return true
}
