/**
 * The recently read list (spec 18/46 RSM-002).
 *
 * Twenty documents, newest first, each with its progress in words rather than only a bar, because a bar alone
 * says nothing to a reader who cannot see it. A pinned document keeps its place when the list fills up; a
 * removed one is gone from the list and nothing else changes.
 */

export interface RecentDocument {
  id: string
  title: string
  /** Progress, 0 to 100. */
  percent: number
  /** ISO timestamp of the last open. */
  openedAt: string
  pinned?: boolean
}

/** How many documents the list keeps. */
export const RECENT_LIMIT = 20

const byNewest = (a: RecentDocument, b: RecentDocument) => b.openedAt.localeCompare(a.openedAt)

/**
 * Records an open. The document moves to its timestamp, the list is capped, and a pinned document is never the
 * one dropped: the cap is filled with unpinned documents and the pinned ones stay on top of them.
 */
export function recordOpen(list: readonly RecentDocument[], doc: RecentDocument): RecentDocument[] {
  const without = list.filter((item) => item.id !== doc.id)
  const pinned = without.filter((item) => item.pinned === true)
  const rest = without.filter((item) => item.pinned !== true).sort(byNewest)
  const entry: RecentDocument = { ...doc }
  const pinnedNext = entry.pinned ? [...pinned, entry] : pinned
  const restNext = entry.pinned ? rest : [entry, ...rest].sort(byNewest)
  const room = Math.max(0, RECENT_LIMIT - pinnedNext.length)
  return [...pinnedNext, ...restNext.slice(0, room)]
}

export function removeRecent(list: readonly RecentDocument[], id: string): RecentDocument[] {
  return list.filter((item) => item.id !== id)
}

export function togglePin(list: readonly RecentDocument[], id: string): RecentDocument[] {
  return list.map((item) => (item.id === id ? { ...item, pinned: !item.pinned } : item))
}

/** The progress in words beside the bar, so the number is readable rather than only visible. */
export function progressLabelKey(): string {
  return 'l6.reader.recent.progress'
}

/** Rounded progress, because a bar that claims 43.7 percent is noise. */
export function progressPercent(percent: number): number {
  if (!Number.isFinite(percent)) return 0
  return Math.round(Math.min(100, Math.max(0, percent)))
}
