/**
 * Starting in a room or with a partner (spec 08 file 27, AMB-2703). Only the
 * planned length and the start moment are shared; scene, sound and breaks stay
 * on each person's own device.
 */
import { liveMembership, type RoomMembershipRecord } from '../resume/room-presence'

/** Rule 3: the shared count each device renders in its own language. */
export const ROOM_COUNTDOWN_SECONDS = 3

/** Rule 1: what crosses the wire, and nothing else. */
export interface RoomStartRequest {
  plannedMinutes: number
  startsAtMs: number
}

export function roomStartPayload(plannedMinutes: number, startsAtMs: number): RoomStartRequest {
  return { plannedMinutes, startsAtMs }
}

/** Rule 1: anything a device keeps to itself must never appear in the payload. */
export const ROOM_PAYLOAD_FIELDS: (keyof RoomStartRequest)[] = ['plannedMinutes', 'startsAtMs']

export interface ReadyState {
  deviceId: string
  ready: boolean
}

/** Rule 3 and rule 5: the room starts only when every device confirms for itself. */
export function readyToStart(devices: ReadyState[]): boolean {
  return devices.length > 0 && devices.every((device) => device.ready)
}

/** Rule 6: no session exists for someone who did not confirm. */
export function sessionCreatedFor(confirmed: boolean): boolean {
  return confirmed
}

/**
 * Rule 4: a late joiner starts at the moment they join and keeps their own
 * start time, not the room's.
 */
export function participantStartMs(startsAtMs: number, joinedAtMs: number): number {
  return Math.max(startsAtMs, joinedAtMs)
}

/** Rule 7: leaving the room does not end the session. */
export function leavingRoomEndsSession(): false {
  return false
}

/**
 * The room a session started now belongs to, for `focus_session_records.room_id`. Only a seat a
 * live room screen confirmed counts; otherwise the record carries no room.
 */
export function roomIdForSession(
  membership: RoomMembershipRecord | null | undefined,
  nowMs: number,
): string | undefined {
  return liveMembership(membership, nowMs).roomCode
}
