'use client'

/**
 * The study-room membership this device may claim (spec 08 file 13, AMB-1304).
 *
 * The room screen at /rooms/[code] writes the record while its socket holds a seat and refreshes
 * it on a heartbeat; this hook reads it back for the focus screen. A record no live room screen
 * has confirmed in the last minute reads as no room, so the focus screen never names a room the
 * person is not in. Leaving from here clears the record, and the room screen, which watches the
 * same key, closes its socket.
 */
import { useCallback, useEffect, useState } from 'react'
import {
  NO_ROOM_MEMBERSHIP,
  ROOM_MEMBERSHIP_HEARTBEAT_MS,
  liveMembership,
  type RoomMembershipRecord,
} from '@learning-hub/core/focus/resume/room-presence'

/** Where the membership is kept, shared with the focus lock panel. */
export const ROOM_MEMBERSHIP_KEY = 'focus.lock.room'

export function readRoomMembership(): RoomMembershipRecord {
  try {
    const raw = window.localStorage.getItem(ROOM_MEMBERSHIP_KEY)
    return raw === null ? NO_ROOM_MEMBERSHIP : (JSON.parse(raw) as RoomMembershipRecord)
  } catch {
    return NO_ROOM_MEMBERSHIP
  }
}

export function writeRoomMembership(next: RoomMembershipRecord): void {
  // A refused write leaves the membership unrecorded on this device; the seat itself is held by
  // the room, so a throw here would only break the heartbeat that calls it.
  try {
    window.localStorage.setItem(ROOM_MEMBERSHIP_KEY, JSON.stringify(next))
  } catch {
    // Recorded nowhere: the next heartbeat writes again.
  }
}

/** The live membership, re-read on a storage change in another tab and on the heartbeat. */
export function useRoomMembership(): {
  room: RoomMembershipRecord
  writeRoom: (next: RoomMembershipRecord) => void
} {
  const [room, setRoom] = useState<RoomMembershipRecord>(NO_ROOM_MEMBERSHIP)
  const refresh = useCallback(() => setRoom(liveMembership(readRoomMembership(), Date.now())), [])
  useEffect(() => {
    refresh()
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === ROOM_MEMBERSHIP_KEY) refresh()
    }
    window.addEventListener('storage', onStorage)
    const id = setInterval(refresh, ROOM_MEMBERSHIP_HEARTBEAT_MS)
    return () => {
      window.removeEventListener('storage', onStorage)
      clearInterval(id)
    }
  }, [refresh])
  const writeRoom = useCallback((next: RoomMembershipRecord) => {
    writeRoomMembership(next)
    setRoom(liveMembership(next, Date.now()))
  }, [])
  return { room, writeRoom }
}
