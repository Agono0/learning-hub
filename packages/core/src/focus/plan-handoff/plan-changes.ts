/**
 * Plan changes during a session (spec 08 file 18, AMB-1802). Detected on the
 * slow refresh, applied quietly, and never confirmed mid session.
 */

/** Rule 1: changes are found on the refresh, never pushed. */
export function detectedOnRefresh(): 'refresh' {
  return 'refresh'
}

/** Rule 2: an updated next block swaps in with no animation and no sound. */
export function nextBlockUpdate(): { animate: false; sound: false } {
  return { animate: false, sound: false }
}

/** Rule 3: the displayed title follows the plan; the session task does not. */
export function titleChange(input: {
  shownTitle: string
  sessionTask: string
  remoteTitle: string
}): {
  shownTitle: string
  sessionTask: string
} {
  return { shownTitle: input.remoteTitle, sessionTask: input.sessionTask }
}

/** Rule 4: a deleted block leaves the session running and removes its line. */
export function afterBlockDeleted(): { sessionContinues: true; blockLine: null } {
  return { sessionContinues: true, blockLine: null }
}

/** Rule 5: a newly inserted block is never started by itself. */
export function startsInsertedBlock(): false {
  return false
}

/** Rule 6: nothing is asked mid session; the wrap up carries the note. */
export function asksToConfirm(): false {
  return false
}

export function wrapUpNote(changed: boolean): string | null {
  return changed ? 'Your plan changed during this session.' : null
}

/** Rule 7: while the screen is locked, a change waits for the lock to end. */
export function whileLocked(lockActive: boolean): 'held' | 'shown' {
  return lockActive ? 'held' : 'shown'
}
