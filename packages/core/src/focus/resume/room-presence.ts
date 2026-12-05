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

/** The catalog key of the neutral line a removal or a leave shows (focus-start lane). */
export const ROOM_LEFT_NOTE_KEY = 'focStart.discard.roomLeft'

/** Rule 4: removed after the away limit, with a neutral note, and the local session can continue. */
export function removalAfterAway(
  awayMinutes: number,
): { removed: true; noteKey: typeof ROOM_LEFT_NOTE_KEY } | null {
  if (awayMinutes < ROOM_AWAY_REMOVE_MINUTES) return null
  return { removed: true, noteKey: ROOM_LEFT_NOTE_KEY }
}

/** Rule 6: a host cannot resume anyone else's session. */
export function hostCanResumeOthers(): false {
  return false
}

/** Rule 7: the room service receives a presence state and nothing else. */
export const ROOM_PAYLOAD_FIELDS = ['presence'] as const

/**
 * What this device may say about a room, on this device only. The room screen writes it while its
 * socket is connected and the person holds a seat, and refreshes `seenAtMs` on a heartbeat. The
 * focus screen reads it back, so a screen can name a room only while a live room screen reports it.
 */
export interface RoomMembershipRecord {
  inRoom: boolean
  host: boolean
  ended: boolean
  /** The room code. A record without one (the old local toggle) is no membership. */
  roomCode?: string
  /** Device clock, ms, when the room screen last confirmed the seat. */
  seenAtMs?: number
}

export const NO_ROOM_MEMBERSHIP: RoomMembershipRecord = { inRoom: false, host: false, ended: false }

/** How often the room screen confirms the seat. */
export const ROOM_MEMBERSHIP_HEARTBEAT_MS = 15_000

/** A membership nobody has confirmed for this long is gone (the same 60 s a dropped socket gets). */
export const ROOM_MEMBERSHIP_FRESH_MS = 60_000

/** The record a room screen writes for a seat it holds right now. */
export function seatedMembership(
  roomCode: string,
  host: boolean,
  nowMs: number,
): RoomMembershipRecord {
  return { inRoom: true, host, ended: false, roomCode, seenAtMs: nowMs }
}

/**
 * The membership a screen may show. A flag with no room code, or one no live room screen has
 * confirmed lately, reads as no room, so nothing claims a room the person is not in.
 */
export function liveMembership(
  record: RoomMembershipRecord | null | undefined,
  nowMs: number,
): RoomMembershipRecord {
  if (!record || !record.inRoom || !record.roomCode) return NO_ROOM_MEMBERSHIP
  if (typeof record.seenAtMs !== 'number') return NO_ROOM_MEMBERSHIP
  if (nowMs - record.seenAtMs >= ROOM_MEMBERSHIP_FRESH_MS) return NO_ROOM_MEMBERSHIP
  return record
}
