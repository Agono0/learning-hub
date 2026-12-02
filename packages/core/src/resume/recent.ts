/**
 * Recently read list (spec 18.46 RSM-002). Twenty items, pinned items survive the cap.
 */

export const RECENT_LIMIT = 20

export interface RecentEntry {
  docId: string
  title: string
  percent: number
  openedAt: number
  pinned: boolean
}

/**
 * Rule 1 with rule 4: the newest open goes to the front and the list holds twenty, but a pinned entry is
 * never the one evicted. Evicting the oldest entry regardless of its pin is the bug this shape avoids.
 */
export function touchRecent(
  list: readonly RecentEntry[],
  entry: Omit<RecentEntry, 'pinned'>,
): RecentEntry[] {
  const previous = list.find((e) => e.docId === entry.docId)
  const next: RecentEntry[] = [
    { ...entry, pinned: previous?.pinned ?? false },
    ...list.filter((e) => e.docId !== entry.docId),
  ]
  if (next.length <= RECENT_LIMIT) return next
  // Evict from the oldest end, skipping pinned entries. Taking the overflow from the front would drop the
  // document that was just opened.
  const over = next.length - RECENT_LIMIT
  const drop = new Set<number>()
  for (let i = next.length - 1; i >= 0 && drop.size < over; i--) {
    if (!next[i]!.pinned) drop.add(i)
  }
  return next.filter((_, i) => !drop.has(i))
}

export function removeRecent(list: readonly RecentEntry[], docId: string): RecentEntry[] {
  return list.filter((e) => e.docId !== docId)
}

export function setPinned(
  list: readonly RecentEntry[],
  docId: string,
  pinned: boolean,
): RecentEntry[] {
  return list.map((e) => (e.docId === docId ? { ...e, pinned } : e))
}

/** Rule 2: the progress bar always has its number beside it. */
export function progressText(entry: RecentEntry): { key: string; params: Record<string, string> } {
  return { key: 'l6v.resume.progress', params: { percent: String(Math.round(entry.percent)) } }
}
