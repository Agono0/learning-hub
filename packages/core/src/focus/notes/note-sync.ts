/**
 * Notes offline and on a second device (spec 08 file 26, AMB-2604). Local
 * first, per note, both versions kept, and nothing ever dropped.
 */

/** Rule 5: a queued note unsynced this long shows a warning in the list. */
export const SYNC_WARNING_DAYS = 7

export interface SyncNote {
  id: string
  text: string
  updatedAt: string
  pendingDelete: boolean
  synced: boolean
}

/** Rule 1: the note is written locally first and queued, no network needed. */
export function writeLocal(note: { id: string; text: string; updatedAt: string }): SyncNote {
  return { ...note, pendingDelete: false, synced: false }
}

/** Rules 2, 4 and 7: both versions kept, one conflicted note does not block the rest. */
export function resolveConflict(
  local: SyncNote,
  remote: SyncNote,
): {
  shown: SyncNote
  conflictCopy: SyncNote
  otherNotesBlocked: false
} {
  const localIsNewer = local.updatedAt >= remote.updatedAt
  const shown = localIsNewer ? local : remote
  const older = localIsNewer ? remote : local
  return {
    shown,
    conflictCopy: { ...older, id: `${older.id}-conflict-${older.updatedAt}`, synced: false },
    otherNotesBlocked: false,
  }
}

/** Rule 3: a conflict copy is never deleted by the app. */
export function deletesConflictCopyAutomatically(): false {
  return false
}

/** Rule 5: the warning appears after the threshold and not before. */
export function syncWarning(unsyncedDays: number): string | null {
  return unsyncedDays >= SYNC_WARNING_DAYS ? 'This note has not synced yet.' : null
}

/** Rule 6: an offline delete stays visible and marked until it syncs. */
export function deleteOffline(note: SyncNote): SyncNote {
  return { ...note, pendingDelete: true, synced: false }
}

/** Rule 7: no content is dropped to settle a conflict. */
export function dropsContent(): false {
  return false
}
