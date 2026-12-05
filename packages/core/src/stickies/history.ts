/**
 * Sticky edit history and tombstones (COL-1013).
 * Earlier texts are kept 30 days. A deleted sticky keeps a tombstone with no text after 30 days.
 */

export const STICKY_HISTORY_KEEP_MS = 30 * 24 * 60 * 60 * 1000

export interface EditEntry {
  text: string
  editedAt: number
  editorId: string
}

export interface StickyHistory {
  stickyId: string
  authorId: string
  entries: EditEntry[]
}

/** Each edit keeps the previous text. */
export function recordEdit(history: StickyHistory, previousText: string, editorId: string, at: number): StickyHistory {
  return {
    ...history,
    entries: [...history.entries, { text: previousText, editedAt: at, editorId }],
  }
}

export function pruneHistory(history: StickyHistory, now: number): StickyHistory {
  return {
    ...history,
    entries: history.entries.filter((e) => now - e.editedAt < STICKY_HISTORY_KEEP_MS),
  }
}

/** Only the author sees earlier texts. An owner can see them for moderation. */
export function visibleHistory(history: StickyHistory, viewer: { id: string; role: string }): EditEntry[] {
  if (viewer.id === history.authorId || viewer.role === 'owner') return history.entries
  return []
}

export interface Tombstone {
  stickyId: string
  deletedAt: number
  text: string | null
}

export function tombstone(stickyId: string, text: string, deletedAt: number): Tombstone {
  return { stickyId, deletedAt, text }
}

/** After 30 days the tombstone keeps its id for sync but holds no text. */
export function ageTombstone(t: Tombstone, now: number): Tombstone {
  if (now - t.deletedAt < STICKY_HISTORY_KEEP_MS) return t
  return { ...t, text: null }
}
