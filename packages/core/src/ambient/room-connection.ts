/**
 * Reconnection and room failure states (AMB-806).
 *
 * A dropped connection recovers quietly: exponential backoff from one second to
 * thirty, at most six attempts, then a manual retry. On reconnect the shared
 * timer is resynced from the server and missed events are never replayed as if
 * they happened now. A room that closed while the user was offline says so and
 * leaves the personal session running, because the personal timer and the study
 * log never depend on the room. The app never rejoins a room the user left.
 */

export const ROOM_RECONNECT_EVENT = 'room.reconnect' as const
export const ROOM_FAILED_EVENT = 'room.failed' as const

/** Backoff shape (rule 1). */
export const BACKOFF = { startMs: 1_000, maxMs: 30_000, maxAttempts: 6 } as const

export const ROOM_CLOSED_KEY = 'ambient.room.closed'

/** The delay before the next attempt, doubling from one second and capped at thirty. */
export function nextBackoff(attempt: number): number {
  const index = Math.max(0, Math.min(attempt, BACKOFF.maxAttempts))
  return Math.min(BACKOFF.maxMs, BACKOFF.startMs * 2 ** index)
}

export type ConnectionAction = 'retry' | 'manual-retry' | 'room-closed' | 'stay-out'

export interface ConnectionPlan {
  action: ConnectionAction
  delayMs: number
  messageKey: string | null
}

/** What the client does after a drop (rules 1, 3 and 7). */
export function connectionPlan(opts: {
  /** How many attempts have already failed. */
  attempt: number
  /** True when the user left the room themselves. */
  userLeft: boolean
  /** True when the room closed while the user was offline. */
  roomClosedWhileOffline: boolean
}): ConnectionPlan {
  if (opts.userLeft) return { action: 'stay-out', delayMs: 0, messageKey: null }
  if (opts.roomClosedWhileOffline) {
    return { action: 'room-closed', delayMs: 0, messageKey: ROOM_CLOSED_KEY }
  }
  if (opts.attempt >= BACKOFF.maxAttempts) {
    return { action: 'manual-retry', delayMs: 0, messageKey: 'ambient.room.retry-manual' }
  }
  return { action: 'retry', delayMs: nextBackoff(opts.attempt), messageKey: null }
}

/** The shared timer is resynced from the server; nothing is replayed (rule 2). */
export function resyncTimer(serverRemainingMs: number): {
  remainingMs: number
  replayMissedEvents: false
  event: typeof ROOM_RECONNECT_EVENT
} {
  return {
    remainingMs: Math.max(0, serverRemainingMs),
    replayMissedEvents: false,
    event: ROOM_RECONNECT_EVENT,
  }
}

/** The personal session never depends on the room (rule 4). */
export function personalSessionUnaffected(): { timer: 'independent'; studyLog: 'independent' } {
  return { timer: 'independent', studyLog: 'independent' }
}

/** Presence is re-announced with the current state after a reconnect (rule 6). */
export function presenceAfterReconnect(): { announce: 'current-state'; stale: false } {
  return { announce: 'current-state', stale: false }
}

/** A server error shows a code and a retry and says nothing about other people (rule 5). */
export function roomError(code: string): {
  code: string
  retry: true
  participantInfo: null
  event: typeof ROOM_FAILED_EVENT
} {
  return { code, retry: true, participantInfo: null, event: ROOM_FAILED_EVENT }
}
