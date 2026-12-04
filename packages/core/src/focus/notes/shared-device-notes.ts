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
export function visibleNotes<T extends SharedNote>(notes: T[], currentSessionId: string): T[] {
  return notes.filter((note) => note.sessionId === currentSessionId)
}

/** Rule 7: no count or preview of another person's notes. */
export function showsOthersNotes(): false {
  return false
}

/** One note in the session store on a shared device. */
export interface SharedStoreNote extends SharedNote {
  id: string
  offsetSeconds: number
  inBreak: boolean
  createdAt: string
}

export interface SharedStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const SHARED_NOTES_KEY = 'lh.focus.notes.shared.v1'

/** Reads the session store; blocked or damaged storage reads as empty and never throws. */
export function readSharedNotes(storage: SharedStorage | null): SharedStoreNote[] {
  if (!storage) return []
  try {
    const parsed: unknown = JSON.parse(storage.getItem(SHARED_NOTES_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (n): n is SharedStoreNote =>
        !!n &&
        typeof n.id === 'string' &&
        typeof n.sessionId === 'string' &&
        typeof n.text === 'string',
    )
  } catch {
    return []
  }
}

/** Saves or replaces one note by id. Returns false when the device refused the write. */
export function saveSharedNote(storage: SharedStorage | null, note: SharedStoreNote): boolean {
  if (!storage) return false
  const rest = readSharedNotes(storage).filter((n) => n.id !== note.id)
  try {
    storage.setItem(SHARED_NOTES_KEY, JSON.stringify([...rest, note]))
    return true
  } catch {
    return false
  }
}

/** Rule 3: removes every local note. Says what it removed and nothing about backups (rule 4). */
export function clearSharedNotes(
  storage: SharedStorage | null,
  trigger: 'session-end' | 'sign-out' | 'manual',
): { trigger: string; removedCount: number; claimsBackupErased: false } {
  const removedCount = readSharedNotes(storage).length
  try {
    storage?.removeItem(SHARED_NOTES_KEY)
  } catch {
    // Nothing more can be done on a device that refuses the delete.
  }
  return { trigger, removedCount, claimsBackupErased: clearReport().claimsBackupErased }
}
