/**
 * Search inside one book (spec 18/25 EPB-005).
 *
 * Local, over the text the book already holds: a reflowed book's chapters, a fixed book's page text layers. Matching
 * goes through the platform's Arabic fold (`foldArabicWithMap`, the same one `diacritics.ts` uses), so a bare word
 * finds its vocalized form, and each hit comes back as a range in the ORIGINAL text, grown to cover the marks of the
 * letters it matched. Nothing here edits text: the snippet shows what the author wrote.
 *
 * The count is the true total. A list is capped so a one-letter query cannot ship a book's worth of snippets, but the
 * number a person reads says how many places match, not how many fit on the screen.
 */
import { foldArabicWithMap, highlightRange, normalizeArabic } from '../i18n/arabic-text'

export interface BookSearchUnit {
  /** Position in reading order: the chapter index, or the page index of a fixed book. */
  ordinal: number
  title: string
  text: string
}

export interface BookSearchHit {
  /** Range of the match in the unit's original text. */
  start: number
  end: number
  /** A window of the original text around the match, on one line. */
  snippet: string
  /** Where the match sits inside `snippet`, so the surface can mark it without searching again. */
  matchStart: number
  matchEnd: number
}

export interface BookSearchGroup {
  ordinal: number
  title: string
  /** Every match in this unit, even when `hits` is shorter. */
  count: number
  hits: BookSearchHit[]
}

export interface BookSearchResult {
  query: string
  /** Every match in the book. */
  total: number
  groups: BookSearchGroup[]
  /** True when some matches are counted but not listed. */
  truncated: boolean
}

export const BOOK_SEARCH_MAX_QUERY = 200
export const BOOK_SEARCH_HITS_PER_UNIT = 20
export const BOOK_SEARCH_MAX_LISTED = 200
const SNIPPET_RADIUS = 48

export function cleanBookQuery(query: string): string {
  return query.replace(/\s+/g, ' ').trim().slice(0, BOOK_SEARCH_MAX_QUERY)
}

function snippetAround(
  text: string,
  start: number,
  end: number,
): { snippet: string; matchStart: number; matchEnd: number } {
  let from = Math.max(0, start - SNIPPET_RADIUS)
  let to = Math.min(text.length, end + SNIPPET_RADIUS)
  // Start and stop on a space when there is one nearby, so a snippet does not open or close mid-word.
  if (from > 0) {
    const space = text.indexOf(' ', from)
    if (space >= 0 && space < start) from = space + 1
  }
  if (to < text.length) {
    const space = text.lastIndexOf(' ', to)
    if (space > end) to = space
  }
  // One line, same length: each newline or tab becomes a space, so the offsets below stay true.
  const snippet = text.slice(from, to).replace(/[\r\n\t]/g, ' ')
  return { snippet, matchStart: start - from, matchEnd: end - from }
}

/** Every non-overlapping match of `query` in `text`, as ranges of the original, in order. */
export function findBookMatches(text: string, query: string): { start: number; end: number }[] {
  const key = normalizeArabic(query)
  if (key === '') return []
  const folded = foldArabicWithMap(text)
  const out: { start: number; end: number }[] = []
  let at = folded.text.indexOf(key)
  while (at >= 0) {
    const range = highlightRange(text, folded, at, at + key.length)
    if (range) out.push(range)
    at = folded.text.indexOf(key, at + key.length)
  }
  return out
}

export function searchBook(units: readonly BookSearchUnit[], rawQuery: string): BookSearchResult {
  const query = cleanBookQuery(rawQuery)
  const result: BookSearchResult = { query, total: 0, groups: [], truncated: false }
  if (normalizeArabic(query) === '') return result
  let listed = 0
  for (const unit of units) {
    const matches = findBookMatches(unit.text, query)
    if (matches.length === 0) continue
    result.total += matches.length
    const room = Math.max(0, Math.min(BOOK_SEARCH_HITS_PER_UNIT, BOOK_SEARCH_MAX_LISTED - listed))
    const hits = matches
      .slice(0, room)
      .map((m) => ({ ...m, ...snippetAround(unit.text, m.start, m.end) }))
    listed += hits.length
    if (hits.length < matches.length) result.truncated = true
    result.groups.push({ ordinal: unit.ordinal, title: unit.title, count: matches.length, hits })
  }
  return result
}

/**
 * Where a hit sits among the lines the reader draws. Search runs over the chapter's plain text, the lines joined by one
 * newline each, so a hit's offsets count from the start of that text; the reader draws lines, so it needs the line and
 * the offsets inside it. Null when the range does not fall inside one line (it cannot, for a query with no newline).
 */
export function locateInLines(
  lines: readonly { text: string }[],
  start: number,
  end: number,
): { line: number; start: number; end: number } | null {
  let base = 0
  for (let line = 0; line < lines.length; line += 1) {
    const length = lines[line]!.text.length
    if (start >= base && end <= base + length && end > start) {
      return { line, start: start - base, end: end - base }
    }
    base += length + 1
  }
  return null
}

export interface MarkedRun {
  text: string
  marked: boolean
}

/**
 * Cut a run's text so the part inside `[start, end)` (offsets in the whole line) is its own piece. The pieces
 * reassemble into the run exactly; only the `marked` flag differs, so the renderer wraps and never edits text.
 * `runStart` is where the run begins inside its line.
 */
export function markRun(text: string, runStart: number, start: number, end: number): MarkedRun[] {
  const from = Math.max(0, start - runStart)
  const to = Math.min(text.length, end - runStart)
  if (to <= from) return [{ text, marked: false }]
  const out: MarkedRun[] = []
  if (from > 0) out.push({ text: text.slice(0, from), marked: false })
  out.push({ text: text.slice(from, to), marked: true })
  if (to < text.length) out.push({ text: text.slice(to), marked: false })
  return out
}

export interface LibraryTitle {
  id: number
  title: string
  /** The queue priority; it breaks ties between equal matches so the order is stable and meaningful. */
  priority: number
}

export const LIBRARY_SCORE = {
  exact: 100,
  prefix: 80,
  wordStart: 60,
  contains: 40,
  allWords: 20,
} as const

function titleScore(title: string, key: string, words: readonly string[]): number {
  if (title === key) return LIBRARY_SCORE.exact
  if (title.startsWith(key)) return LIBRARY_SCORE.prefix
  if (title.split(' ').some((word) => word.startsWith(key))) return LIBRARY_SCORE.wordStart
  if (title.includes(key)) return LIBRARY_SCORE.contains
  if (words.length > 1 && words.every((word) => title.includes(word))) return LIBRARY_SCORE.allWords
  return 0
}

/**
 * Library search over titles, best match first. The same Arabic fold as the in-book search, so a vocalized title is
 * found by its bare word. An exact title beats a prefix, a prefix beats a word start, a word start beats a match in
 * the middle, and a query of several words matches a title holding all of them in any order. Equal scores keep the
 * queue order (priority, then newest). A source listed twice is returned once. A blank query or one that matches
 * nothing returns an empty list: the caller shows the library as it is, or the empty state.
 */
export function rankLibraryTitles(
  entries: readonly LibraryTitle[],
  rawQuery: string,
): { id: number; score: number }[] {
  const key = normalizeArabic(cleanBookQuery(rawQuery))
  if (key === '') return []
  const words = key.split(' ').filter(Boolean)
  const best = new Map<number, { entry: LibraryTitle; score: number }>()
  for (const entry of entries) {
    const score = titleScore(normalizeArabic(entry.title), key, words)
    if (score === 0) continue
    const kept = best.get(entry.id)
    if (!kept || score > kept.score) best.set(entry.id, { entry, score })
  }
  return [...best.values()]
    .sort(
      (a, b) => b.score - a.score || b.entry.priority - a.entry.priority || b.entry.id - a.entry.id,
    )
    .map(({ entry, score }) => ({ id: entry.id, score }))
}
