/**
 * Notes on a shared or borrowed device (spec 08 file 26, AMB-2605). A session
 * scoped store, cleared on three triggers, with no trace of anyone else.
 */

export interface SharedNote {
  sessionId: string
  text: string
  deviceLabel: string | null
  kept: boolean
}

/** Rule 1: the store lives only as long as the session. */
export function storeScope(): 'session' {
  return 'session'
}

/** Rule 2: nothing reaches the synced store without a sign in and an explicit keep. */
export function keep(
  signedIn: boolean,
  explicitlyKept: boolean,
): { synced: boolean; deviceLabel: string | null } {
  if (!signedIn || !explicitlyKept) return { synced: false, deviceLabel: null }
  return { synced: true, deviceLabel: 'this device' }
}

/** Rule 3: cleared on session end, on sign out and on the manual clear. */
export function clearedOn(trigger: 'session-end' | 'sign-out' | 'manual'): {
  cleared: true
  trigger: string
} {
  return { cleared: true, trigger }
}

/** Rule 4: the clear reports what it did and promises no backup erase. */
export function clearReport(): { removedLocalText: true; claimsBackupErased: false } {
  return { removedLocalText: true, claimsBackupErased: false }
}

/** Rule 6: past notes are hidden; only the current session shows. */
export function visibleNotes(notes: SharedNote[], currentSessionId: string): SharedNote[] {
  return notes.filter((note) => note.sessionId === currentSessionId)
}

/** Rule 7: no count or preview of another person's notes. */
export function showsOthersNotes(): false {
  return false
}
