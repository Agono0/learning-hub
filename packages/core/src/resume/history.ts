/**
 * The reading history log (spec 18/46 RSM-003).
 *
 * A private list of what was opened and when, which the reader can turn off, clear, search and export. It is
 * never shared with anyone: the list is about the reader's attention, not about the documents, and nothing in
 * this module has a path that would put it in a share, a feed or a sync payload for someone else.
 */

export interface HistoryEntry {
  id: string
  title: string
  /** ISO timestamp of the open. */
  openedAt: string
}

/** How many opens are kept, so the log does not grow without a bound. */
export const HISTORY_LIMIT = 500

/** The log is on unless the reader turned it off. */
export function historyEnabled(stored: unknown): boolean {
  return stored !== false && stored !== 'false'
}

/** Records an open, unless the log is off. Newest first, capped. */
export function recordHistory(
  list: readonly HistoryEntry[],
  entry: HistoryEntry,
  enabled: boolean,
): HistoryEntry[] {
  if (!enabled) return [...list]
  const next = [
    entry,
    ...list.filter((item) => item.openedAt !== entry.openedAt || item.id !== entry.id),
  ]
  return next.sort((a, b) => b.openedAt.localeCompare(a.openedAt)).slice(0, HISTORY_LIMIT)
}

export function clearHistory(): HistoryEntry[] {
  return []
}

/** Search by title, ignoring case and surrounding space. */
export function searchHistory(list: readonly HistoryEntry[], query: string): HistoryEntry[] {
  const needle = query.trim().toLowerCase()
  if (needle === '') return [...list]
  return list.filter((entry) => entry.title.toLowerCase().includes(needle))
}

/** The log as text, one line per open, so an export is readable without a viewer. */
export function exportHistory(list: readonly HistoryEntry[]): string {
  return list.map((entry) => `${entry.openedAt.slice(0, 10)} · ${entry.title}`).join('\n')
}

/** The history is never shared: this constant is the promise, and the tests hold it. */
export const HISTORY_IS_SHARED = false

export const HISTORY_OFF_NOTE_KEY = 'l6.reader.history.offNote'
