/**
 * What the room screen reads off a room to decide who may do what (spec SOC-1301 to SOC-1304).
 *
 * The rules themselves live on the server in `@learning-hub/core/groups/room-host`; this module
 * only turns the broadcast room state into the few answers the screen needs, so the screen and the
 * render proof agree on one source and no component re-derives a role on its own.
 */
import type { StudyRoomState } from '@learning-hub/core/online'

export type RoomRole = 'host' | 'co_host' | 'participant'

/** The role this participant holds in this room, from the room's own host and co-host lists. */
export function roleOf(room: StudyRoomState, participantId: string | null): RoomRole {
  if (!participantId) return 'participant'
  if (room.hostId === participantId) return 'host'
  if (room.coHostIds.includes(participantId)) return 'co_host'
  return 'participant'
}

/** Host and co-host both see the host tools; only the host changes seats, co-hosts or locks. */
export function mayUseHostTools(room: StudyRoomState, participantId: string | null): boolean {
  const role = roleOf(room, participantId)
  return role === 'host' || role === 'co_host'
}

export function isHost(room: StudyRoomState, participantId: string | null): boolean {
  return roleOf(room, participantId) === 'host'
}

/** Seats taken and seats left. The queue never counts as seated. */
export function seatCounts(room: StudyRoomState): {
  filled: number
  capacity: number
  free: number
} {
  const filled = room.participants.length
  return { filled, capacity: room.capacity, free: Math.max(0, room.capacity - filled) }
}

/** Where this person stands in the queue, or -1 when they are not waiting. */
export function waitingPosition(room: StudyRoomState, participantId: string | null): number {
  if (!participantId) return -1
  return room.queue.findIndex((q) => q.id === participantId)
}

/** True while this person is muted by the host: they keep their seat and lose their voice. */
export function isMuted(room: StudyRoomState, participantId: string | null): boolean {
  return participantId !== null && room.mutedIds.includes(participantId)
}

/** A person the host removed cannot come back with the same verified id. */
export function isRemoved(room: StudyRoomState, participantId: string | null): boolean {
  return participantId !== null && room.removedIds.includes(participantId)
}

/**
 * The catalog key for a `host_refused` code (spec SOC-1303). Both screens that send host actions
 * map the refusal here, so the same refusal reads the same on either one.
 */
export function hostRefusalKey(refused: string): string {
  switch (refused) {
    case 'not_allowed':
      return 'rooms.host.notAllowed'
    case 'capacity_out_of_range':
      return 'rooms.host.refusedCapacity'
    case 'not_a_participant':
    case 'cannot_target_host':
      return 'rooms.host.refusedTarget'
    case 'co_host_limit':
      return 'rooms.host.refusedCoHostLimit'
    case 'no_change':
      return 'rooms.host.refusedNoChange'
    case 'room_full':
      return 'rooms.host.refusedFull'
    case 'removed_by_host':
      return 'rooms.host.refusedRemoved'
    default:
      return 'rooms.host.refusedGeneric'
  }
}
