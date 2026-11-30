/**
 * Unread state for a group (spec SOC-1704). The count comes from a stored read position, not from a
 * read row per message; it is capped in display at 99 while the exact number stays available; and
 * it is per person, never aggregated for an owner or a leader.
 */
export const DISPLAY_CAP = 99

/** How many messages sit after the person's stored position. */
export function unreadCount(total: number, readUpTo: number): number {
  return Math.max(0, total - readUpTo)
}

/** The badge says 99+ above the cap; the group page shows the exact number. */
export function displayCount(count: number): string {
  return count > DISPLAY_CAP ? `${DISPLAY_CAP}+` : String(count)
}

/** Marking read sets the position to the newest message at that moment. */
export function markRead(newestIndex: number): number {
  return newestIndex
}

/** A negative or inconsistent count is recomputed rather than shown, and the recompute is logged. */
export function needsRecompute(total: number, readUpTo: number): boolean {
  return readUpTo < 0 || readUpTo > total
}

/** No owner or leader sees an aggregate of other people's counts. */
export function aggregateForOwner(): null {
  return null
}
