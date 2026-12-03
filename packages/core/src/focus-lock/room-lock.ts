/**
 * Focus lock inside a study room (AMB-1304).
 *
 * Each member locks their own screen. The host's lock changes nothing for
 * guests, and a guest may lock their own screen at any time without the host
 * being told. Leaving a room from a locked screen ends the membership first and
 * the lock second. A room that ends while a guest is locked leaves the guest's
 * own session running. Audio ownership never transfers from the locked screen.
 */

export const ROOM_END_NOTICE_KEY = 'ambient.room.ended-while-locked'

export interface RoomLockRequest {
  /** True when the user is the room host. */
  host: boolean
  /** The lock state of the person asking. */
  selfLocked: boolean
  /** Whether the room host has their own screen locked. */
  hostLocked: boolean
  /** True when the room has ended. */
  roomEnded: boolean
}

export interface RoomLockModel {
  /** A guest's lock is never changed by the host's lock (rules 1 and 2). */
  ownLockAllowed: boolean
  /** The host is never notified that a guest locked (rule 1). */
  notifyHost: false
  /** The room keeps working regardless of any member's lock (rule 2). */
  roomKeepsWorking: true
  /** True when the room ended under a locked guest (rule 7). */
  roomEndNoticeKey: string | null
  /** The guest's own session keeps running after the room ends (rule 7). */
  guestSessionContinues: boolean
}

/** What a room membership means for one member's lock. */
export function roomLockModel(req: RoomLockRequest): RoomLockModel {
  return {
    ownLockAllowed: true,
    notifyHost: false,
    roomKeepsWorking: true,
    roomEndNoticeKey: req.roomEnded && req.selfLocked ? ROOM_END_NOTICE_KEY : null,
    guestSessionContinues: req.roomEnded && !req.host,
  }
}

export interface RoomExitPlan {
  steps: ['leave-room', 'exit-lock']
  /** Leaving with "end and keep the elapsed time" keeps the session running (rule 4). */
  sessionKept: boolean
  /** Audio ownership transfer is not available from the locked screen (rule 6). */
  audioTransferAvailable: false
}

/** Leaving a room from a locked screen, in order (rules 3, 4 and 6). */
export function roomExitPlan(choice: 'end' | 'end-and-keep'): RoomExitPlan {
  return {
    steps: ['leave-room', 'exit-lock'],
    sessionKept: choice === 'end-and-keep',
    audioTransferAvailable: false,
  }
}

/**
 * The room chip is the only presence indicator on the locked screen (rule 5). It
 * names the room's state, not the membership alone: a chip reading "in a room" over
 * a notice reading "the room ended" tells the person two different things.
 */
export function roomChip(inRoom: boolean, ended = false): { show: boolean; key: string } {
  return { show: inRoom, key: ended ? 'ambient.room.chip-ended' : 'ambient.room.chip' }
}

export interface RoomMembership {
  inRoom: boolean
  host: boolean
  ended: boolean
}

/** No membership: the state a person is in until they join a room. */
export const NO_ROOM: RoomMembership = { inRoom: false, host: false, ended: false }

/** Joining a room. A guest unless the caller is the one opening it. */
export function joinRoom(host = false): RoomMembership {
  return { inRoom: true, host, ended: false }
}

/** Leaving a room on purpose: membership gone, nothing left to notice. */
export function leaveRoom(): RoomMembership {
  return NO_ROOM
}

/**
 * The room ending under the person who is in it. Membership is kept so the locked
 * screen can say what happened; the person's own session is untouched (rule 7).
 */
export function endRoom(membership: RoomMembership): RoomMembership {
  return { ...membership, ended: true }
}
