/**
 * A clock in a room and on a shared display (spec 08 file 30, AMB-3004). The
 * room shows the host's time if the host wanted a clock at all; nobody's local
 * time is shown to anyone.
 */

export interface RoomClock {
  /** Rule 1: the host's device time, labelled as the room's. */
  shows: boolean
  label: 'room-time' | null
  source: 'host' | 'display' | 'none'
}

/** Rule 1 and rule 2: the host's clock only, and no participant's local time. */
export function roomClock(hostEnabledClock: boolean): RoomClock {
  return hostEnabledClock
    ? { shows: true, label: 'room-time', source: 'host' }
    : { shows: false, label: null, source: 'none' }
}

/** Rule 3: a shared display shows its own device time. */
export function sharedDisplayClock(): RoomClock {
  return { shows: true, label: null, source: 'display' }
}

/** Rule 4: the timer is shared, the wall clock is not synchronised. */
export function wallClockSynchronised(): false {
  return false
}

/** Rule 5: a participant whose time differs is not told and nothing is reconciled. */
export function participantTimeReconciled(): false {
  return false
}

/** Rule 6: the room's format comes from the host. */
export function roomClockFormat(hostFormat: string): string {
  return hostFormat
}

/** Rule 7: no time zone information on a shared display. */
export function showsZone(): false {
  return false
}
