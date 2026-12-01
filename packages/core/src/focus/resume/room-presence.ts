/**
 * Interruption in a room (spec 08 file 29, AMB-2904). Presence only, never a
 * reason, and the room keeps running for everyone else.
 */

/** Rule 4: a participant away this long is removed with a neutral note. */
export const ROOM_AWAY_REMOVE_MINUTES = 30

export interface PresenceState {
  /** Rule 1: shown only when the participant chose to show presence. */
  shown: boolean
  state: 'running' | 'paused' | 'away'
  /** Rule 5: the room never learns why. */
  reason: null
}

export function presenceAfterInterruption(sharePresence: boolean): PresenceState {
  return { shown: sharePresence, state: sharePresence ? 'paused' : 'away', reason: null }
}

/** Rule 2: everyone else's session is untouched. */
export function roomAffectedByInterruption(): false {
  return false
}

/** Rule 3: returning rejoins at the room's current position, not the paused one. */
export function rejoinPosition(roomElapsedSeconds: number): number {
  return Math.max(0, roomElapsedSeconds)
}

/** Rule 4: removed after the away limit, with a neutral note, and the local session can continue. */
export function removalAfterAway(awayMinutes: number): { removed: true; note: string } | null {
  if (awayMinutes < ROOM_AWAY_REMOVE_MINUTES) return null
  return { removed: true, note: 'Left the room.' }
}

/** Rule 6: a host cannot resume anyone else's session. */
export function hostCanResumeOthers(): false {
  return false
}

/** Rule 7: the room service receives a presence state and nothing else. */
export const ROOM_PAYLOAD_FIELDS = ['presence'] as const
