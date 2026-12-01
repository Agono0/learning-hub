/**
 * Breaks in rooms and on shared displays (spec 08 file 25, AMB-2503). A break
 * is per device and is never announced to anyone else.
 */

/** Rule 1: the timer runs on the participant's own device. */
export function breakTimerScope(): 'own-device' {
  return 'own-device'
}

/** Rule 2: the room scene does not change when one participant takes a break. */
export function roomSceneChangesOnBreak(): false {
  return false
}

/** Rules 3 and 4: the shared display carries neutral art and no personal text. */
export function sharedDisplayBreak(input: { displayRunsSession: boolean }): {
  showsBreakScene: boolean
  art: 'neutral'
  personalText: null
} | null {
  if (!input.displayRunsSession) return null
  return { showsBreakScene: true, art: 'neutral', personalText: null }
}

/** Rule 5: a host can neither set nor see anyone's break settings. */
export function hostSeesBreakSettings(): false {
  return false
}

/** Rule 6: a break does not remove a participant from the room. */
export function leavesRoomOnBreak(): false {
  return false
}

/** Rule 7: no break state reaches the room service. */
export function breakStatePayload(): { fields: string[] } {
  return { fields: [] }
}
