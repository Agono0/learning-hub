/**
 * Search announcements over a long list (LDG-003).
 *
 * Typing in a filter box over thousands of rows produces a new result count on every keystroke. Read
 * aloud, that is unusable: a screen reader would announce a number per letter. So the count is
 * announced once, after the reader pauses, and the number says what was found, including the plain
 * sentence for no results at all.
 *
 * What it does not do: it does not search. It decides when a count is worth saying and what it says.
 */

/** How long typing must be quiet before the count is announced (LDG-003 rule 1). */
export const SEARCH_ANNOUNCE_DELAY_MS = 500

/** An announcement to make, or null when the pause has not happened yet. */
export interface SearchAnnouncement {
  key: string
  params: Record<string, number | string>
}

/**
 * The announcement for one settled query, or null while the reader is still typing (LDG-003 rules 1
 * and 3).
 *
 * `quietMs` is how long it has been since the last keystroke. Below the delay nothing is announced,
 * which is what keeps one pause to one announcement. An empty query announces nothing at all: the
 * list is simply unfiltered again, and saying "0 results" for a cleared box would be wrong.
 */
export function searchAnnouncement(opts: {
  query: string
  count: number
  quietMs: number
}): SearchAnnouncement | null {
  const { query, count, quietMs } = opts
  if (query.trim() === '') return null
  if (quietMs < SEARCH_ANNOUNCE_DELAY_MS) return null
  const results = Math.max(0, Math.floor(count))
  if (results === 0) return { key: 'a16.large.noResults', params: { query: query.trim() } }
  return { key: 'a16.large.resultCount', params: { count: results, query: query.trim() } }
}

/**
 * Whether a new announcement replaces the previous one or is dropped (LDG-003 rule 3).
 *
 * One announcement per pause: a second settled count with the same text is not repeated, and a count
 * that arrives while one is already queued replaces it, so the reader hears the latest number once.
 */
export function shouldAnnounce(
  previous: SearchAnnouncement | null,
  next: SearchAnnouncement | null,
): boolean {
  if (next === null) return false
  if (previous === null) return true
  return (
    previous.key !== next.key ||
    previous.params.count !== next.params.count ||
    previous.params.query !== next.params.query
  )
}
