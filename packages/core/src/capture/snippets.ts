/**
 * Search snippets and match marking (QRY-005).
 *
 * The engine marks what it matched and the client turns those marks into
 * `<mark>`, so the page never re-matches words and never marks more than the
 * engine did. That is the whole point of this module: before it, the page
 * split the snippet on a regex of the query words, so `cat` was marked inside
 * `concatenate` while the database had matched only the word prefix.
 *
 * The markers are private-use characters, chosen because no searchable text
 * carries them: U+E000 for the start of a match and U+E001 for its end.
 */

/** Marker the engine wraps a match in. */
export const MATCH_START = '\uE000'

/** Marker the engine closes a match with. */
export const MATCH_END = '\uE001'

/** Longest snippet the result row shows. */
export const SNIPPET_MAX_CHARS = 160

/** Tokens the engine may return before the final cut in code (FTS5 allows 64). */
export const SNIPPET_TOKENS = 24

/** Every match marker removed, leaving readable text. */
export function toPlainSnippet(marked: string): string {
  return marked.split(MATCH_START).join('').split(MATCH_END).join('')
}

/** How many matches the engine marked in this snippet. */
export function countMatches(marked: string): number {
  if (!marked) return 0
  return marked.split(MATCH_START).length - 1
}

/** True when the snippet carries at least one mark. */
export function hasMatch(marked: string): boolean {
  return marked.includes(MATCH_START)
}

/**
 * The index of the first match inside the plain text, or null. The page uses
 * it to scroll to the first match and to move focus there.
 */
export function firstMatchOffset(marked: string): number | null {
  const at = marked.indexOf(MATCH_START)
  if (at < 0) return null
  return toPlainSnippet(marked.slice(0, at)).length
}

/**
 * Cut a marked snippet to `max` characters at a word boundary, keeping the
 * marks balanced so a `<mark>` can never be left open. An ellipsis is added
 * when something was cut.
 */
export function cutSnippet(marked: string, max: number = SNIPPET_MAX_CHARS): string {
  if (marked.length <= max) return marked
  const budget = max - 1 // room for the ellipsis
  let cut = marked.slice(0, budget)
  // Prefer the last space, unless that would drop most of the snippet.
  const space = cut.lastIndexOf(' ')
  if (space > budget / 2) cut = cut.slice(0, space)
  // Never leave a marker dangling: drop a start marker with no end, and an
  // end marker with no start, rather than producing broken markup.
  const starts = cut.split(MATCH_START).length - 1
  const ends = cut.split(MATCH_END).length - 1
  if (starts > ends) cut = cut.slice(0, cut.lastIndexOf(MATCH_START))
  if (ends > starts) cut = cut.slice(0, cut.lastIndexOf(MATCH_END))
  return `${cut.trimEnd()}…`
}

/**
 * The query terms as the engine treats them: whitespace split, surrounding
 * quotes removed, one-character terms dropped (they match too much to mark).
 */
export function highlightTerms(query: string): string[] {
  return query
    .split(/\s+/)
    .map((term) => term.replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').trim())
    .filter((term) => term.length > 1)
}

/** 'N matches', or null when the row holds one match or none. */
export function matchCountLabel(count: number): string | null {
  return count > 1 ? `${count} matches` : null
}

/** The sentence a page shows when it cannot scroll to the match. */
export const MATCH_NOT_SHOWN = 'Match not shown on this page'
