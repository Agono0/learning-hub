/**
 * RSM-002: the recently read list, capped at twenty, with pins that survive the
 * cap and a remove that only forgets the list row.
 */
import { clampPercent, type ReadingPosition } from './types'

export const RECENT_LIMIT = 20

export interface RecentEntry {
  docId: string
  title: string
  percent: number
  openedAt: string
  pinned?: boolean
}

/** Add or move to the front, then apply the cap: pins first, newest first. */
export function touchRecent(list: RecentEntry[], entry: RecentEntry): RecentEntry[] {
  const existing = list.find((e) => e.docId === entry.docId)
  const merged: RecentEntry = {
    ...entry,
    percent: clampPercent(entry.percent),
    pinned: entry.pinned ?? existing?.pinned ?? false,
  }
  const rest = list.filter((e) => e.docId !== entry.docId)
  const next = [merged, ...rest]
  const pinned = next.filter((e) => e.pinned)
  const unpinned = next.filter((e) => !e.pinned)
  return [...pinned, ...unpinned].slice(0, RECENT_LIMIT)
}

export function pinRecent(list: RecentEntry[], docId: string, pinned: boolean): RecentEntry[] {
  // Pinning moves the row now rather than at the next open: a pin that only takes
  // effect later reads as a broken button.
  const marked = list.map((e) => (e.docId === docId ? { ...e, pinned } : e))
  return [...marked.filter((e) => e.pinned), ...marked.filter((e) => !e.pinned)].slice(
    0,
    RECENT_LIMIT,
  )
}

/** Removing an entry forgets the row; the document and its position stay. */
export function removeRecent(list: RecentEntry[], docId: string): RecentEntry[] {
  return list.filter((e) => e.docId !== docId)
}

/** RSM-002 rule 2: the bar has a text twin. */
export function progressLabel(percent: number): {
  key: 'resume.progress'
  params: { percent: number }
} {
  return { key: 'resume.progress', params: { percent: Math.round(clampPercent(percent)) } }
}

export function recentFromPosition(position: ReadingPosition, title: string): RecentEntry {
  return {
    docId: position.docId,
    title,
    percent: clampPercent(position.percent),
    openedAt: position.updatedAt,
  }
}
