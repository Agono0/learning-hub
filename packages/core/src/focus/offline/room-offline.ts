/**
 * Offline rooms (spec 08 file 23, AMB-2303). The room disconnects plainly and
 * the user's own session keeps running.
 */

/** Rule 1: no heartbeat for this long and the room shows as disconnected. */
export const ROOM_HEARTBEAT_TIMEOUT_SECONDS = 10

export function roomState(secondsSinceHeartbeat: number): 'connected' | 'disconnected' {
  return secondsSinceHeartbeat > ROOM_HEARTBEAT_TIMEOUT_SECONDS ? 'disconnected' : 'connected'
}

/** Rule 1: the message is plain and names no cause. */
export const DISCONNECTED_MESSAGE =
  'The room is not reachable right now. Your session is still running.'

/** Rule 2: the user's own session and scene carry on. */
export function ownSessionContinues(): true {
  return true
}

/** Rule 3: room audio falls back to the last own soundscape at its old gain, with a fade. */
export function audioFallback(lastGain: number): {
  source: 'own-last'
  gain: number
  fadeMs: number
} {
  return { source: 'own-last', gain: Math.min(Math.max(lastGain, 0), 1), fadeMs: 400 }
}

/** Rule 4: on reconnect, one question, defaulting to rejoin while the room exists. */
export function rejoinOffer(
  roomStillExists: boolean,
): { asked: true; default: 'rejoin' | 'stay-alone' } | null {
  if (!roomStillExists) return null
  return { asked: true, default: 'rejoin' }
}

/** Rule 5: rejoining never resets the session or its elapsed time. */
export function elapsedAfterRejoin(elapsedSeconds: number): number {
  return Math.max(0, elapsedSeconds)
}

/** Rule 6: a room that ended while the user was offline says so; the session continues alone. */
export function roomEndedOffline(): { note: string; sessionContinues: true } {
  return {
    note: 'The room ended while you were offline. Your session continues.',
    sessionContinues: true,
  }
}

/** Rule 7: other participants are cleared rather than shown stale. */
export function participantsAfterDisconnect(): [] {
  return []
}
