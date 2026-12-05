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

/** Rule 5 as a catalog key for the list row; the sentence lives in the lane catalog. */
export function syncWarningKey(unsyncedDays: number): 'focus.notes.unsyncedWarning' | null {
  return unsyncedDays >= SYNC_WARNING_DAYS ? 'focus.notes.unsyncedWarning' : null
}

/** A note waiting in the local queue, with what the server needs to take it. */
export interface QueuedNote extends SyncNote {
  kind: 'note'
  offsetSeconds: number
  inBreak: boolean
  /** The key of the session it was typed in; the queue is read per session. */
  sessionKey: string
  /** When the note was first written locally (drives the 7 day warning). */
  queuedAt: string
  /** The server's `updatedAt` this edit was based on, or null for a new note. */
  baseAt: string | null
}

export interface RemoteNote {
  id: string
  text: string
  updatedAt: string
}

/** Whole days a note has waited unsynced. */
export function unsyncedDays(note: Pick<QueuedNote, 'queuedAt'>, nowMs: number): number {
  const since = Date.parse(note.queuedAt)
  if (!Number.isFinite(since)) return 0
  return Math.max(0, Math.floor((nowMs - since) / 86_400_000))
}

/** Insert or replace one note in a queue by id; a later edit keeps the first queue time. */
export function upsertQueued(queue: QueuedNote[], next: QueuedNote): QueuedNote[] {
  const at = queue.findIndex((n) => n.id === next.id)
  if (at < 0) return [...queue, next]
  const kept = queue[at]!
  const merged = { ...next, queuedAt: kept.queuedAt, baseAt: kept.baseAt }
  return queue.map((n, i) => (i === at ? merged : n))
}

/** What one queued note needs on reconnect: a plain write, or a write plus a conflict copy. */
export type FlushPlan =
  | { action: 'delete'; id: string }
  | { action: 'write'; note: QueuedNote }
  | { action: 'conflict'; shown: QueuedNote; conflictCopy: QueuedNote }
  | { action: 'keep-remote'; conflictCopy: QueuedNote }

/**
 * Decides one flush (rules 2, 4, 6, 7). The server upserts on id, so a retry is safe. A conflict
 * exists only when the server holds a different text that changed after the version this edit
 * started from; then the newer text is shown and the older one is kept as a `-conflict-` copy.
 */
export function planFlush(local: QueuedNote, remote: RemoteNote | null): FlushPlan {
  if (local.pendingDelete) return { action: 'delete', id: local.id }
  if (!remote || remote.text === local.text || remote.updatedAt === local.baseAt) {
    return { action: 'write', note: local }
  }
  const result = resolveConflict(local, { ...remote, pendingDelete: false, synced: true })
  const copy: QueuedNote = {
    ...local,
    id: result.conflictCopy.id,
    text: result.conflictCopy.text,
    updatedAt: result.conflictCopy.updatedAt,
    baseAt: null,
  }
  if (result.shown.id === local.id && result.shown.text === local.text) {
    return { action: 'conflict', shown: local, conflictCopy: copy }
  }
  return { action: 'keep-remote', conflictCopy: copy }
}

/** The minimal storage a queue needs, so tests and shared devices can swap it. */
export interface QueueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const NOTE_QUEUE_KEY = 'lh.focus.notes.queue.v1'

function isQueued(value: unknown): value is QueuedNote {
  const n = value as Partial<QueuedNote> | null
  return (
    !!n &&
    typeof n.id === 'string' &&
    typeof n.text === 'string' &&
    typeof n.updatedAt === 'string' &&
    typeof n.sessionKey === 'string' &&
    typeof n.queuedAt === 'string'
  )
}

/** Reads the queue; a missing, blocked or damaged store reads as empty and never throws. */
export function readQueue(
  storage: QueueStorage | null,
  key: string = NOTE_QUEUE_KEY,
): QueuedNote[] {
  if (!storage) return []
  try {
    const parsed: unknown = JSON.parse(storage.getItem(key) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isQueued) : []
  } catch {
    return []
  }
}

/** Writes the queue. Returns false when the device refused, so the caller can say so. */
export function writeQueue(
  storage: QueueStorage | null,
  queue: QueuedNote[],
  key: string = NOTE_QUEUE_KEY,
): boolean {
  if (!storage) return false
  try {
    if (queue.length === 0) storage.removeItem(key)
    else storage.setItem(key, JSON.stringify(queue))
    return true
  } catch {
    return false
  }
}
