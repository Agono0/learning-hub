/**
 * Palette search: the query the server actually sees, and what a screen reader hears about it
 * (spec 16.84 RCN-003).
 *
 * A palette query travels in a URL, so it lands in access logs and proxy logs, and an unbounded
 * paste of an essay is both a privacy and a cost problem. The query is cut before it leaves the
 * browser, the learner is told when that happens, and the result count is announced once per
 * settled query instead of being visible only to the eye.
 */

/** The most characters of a query that are sent to the search endpoint. */
export const SEARCH_QUERY_MAX = 200

export interface CutQuery {
  /** What is safe to send: trimmed, and no longer than the maximum. */
  query: string
  /** True when the typed query was longer and had to be cut. */
  truncated: boolean
}

/**
 * Trim a palette query and cut it to `max` characters, counting characters rather than UTF-16
 * units so an emoji is never split in half and Arabic is not counted as bytes.
 */
export function cutSearchQuery(raw: string, max: number = SEARCH_QUERY_MAX): CutQuery {
  const trimmed = raw.trim()
  const chars = Array.from(trimmed)
  if (chars.length <= max) return { query: trimmed, truncated: false }
  return { query: chars.slice(0, max).join(''), truncated: true }
}

/** The line that tells the learner their query was cut, or null when it was not. */
export function truncationNotice(
  truncated: boolean,
  max: number = SEARCH_QUERY_MAX,
): string | null {
  if (!truncated) return null
  return `Search uses the first ${max} characters.`
}

/**
 * What the live region says about a settled search. `count` is null when the request failed, which
 * is a different message from "no results": telling someone their words found nothing when the
 * search never ran blames them for a fault they cannot fix.
 */
export function searchOutcomeText(count: number | null): string {
  if (count === null) return 'Search is unavailable right now.'
  if (count === 0) return 'No results.'
  if (count === 1) return '1 result.'
  return `${count} results.`
}
