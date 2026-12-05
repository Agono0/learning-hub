/**
 * Search inside an open document (spec 18/02 PDF-005).
 *
 * The search runs over the per page text already extracted for the text layer, so it needs no index and
 * no network. Matching folds what Arabic readers expect to be equal: the diacritics, the alef variants,
 * tatweel, and the Arabic-Indic digits, the same rules the rest of search uses.
 */

export interface PageText {
  page: number
  text: string
}

export interface SearchMatch {
  page: number
  /** Character offsets in the page's own text, so a match can be drawn on its words. */
  start: number
  end: number
}

/** Debounce for the search field, in milliseconds. */
export const SEARCH_DEBOUNCE_MS = 200

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g
const ALEFS = /[\u0622\u0623\u0625\u0671\u0672\u0673]/g
const ALEF_MAQSURA = /\u0649/g
const TATWEEL = /\u0640/g
const ARABIC_INDIC = /[\u0660-\u0669\u06F0-\u06F9]/g

function digitValue(c: string): number {
  const code = c.codePointAt(0)!
  if (code >= 0x0660 && code <= 0x0669) return code - 0x0660
  if (code >= 0x06f0 && code <= 0x06f9) return code - 0x06f0
  return -1
}

/**
 * Fold text for matching. Every fold keeps one character per input character, so offsets found in the
 * folded text are offsets in the original and a match can still be drawn on the page.
 */
export function foldForSearch(text: string): string {
  return text
    .replace(DIACRITICS, '')
    .replace(ALEFS, '\u0627')
    .replace(ALEF_MAQSURA, '\u064A')
    .replace(TATWEEL, '')
    .replace(ARABIC_INDIC, (c) => String(digitValue(c)))
    .toLowerCase()
}

/** Every occurrence of `query` in the pages, in page order then text order. */
export function searchPages(
  query: string,
  pages: readonly PageText[],
  opts: { limit?: number } = {},
): SearchMatch[] {
  const needle = foldForSearch(query.trim())
  if (needle === '') return []
  const limit = Math.max(1, opts.limit ?? 500)
  const out: SearchMatch[] = []
  for (const p of pages) {
    const hay = foldForSearch(p.text)
    let i = hay.indexOf(needle)
    while (i !== -1) {
      out.push({ page: p.page, start: i, end: i + needle.length })
      if (out.length >= limit) return out
      i = hay.indexOf(needle, i + 1)
    }
  }
  return out
}

/** The next match after `at`, wrapping to the first, so next and previous never lose the position. */
export function nextMatch(
  matches: readonly SearchMatch[],
  at: SearchMatch | null,
  direction: 1 | -1 = 1,
): SearchMatch | null {
  if (matches.length === 0) return null
  if (!at) return direction === 1 ? matches[0]! : matches[matches.length - 1]!
  const index = matches.findIndex((m) => m.page === at.page && m.start === at.start)
  if (index === -1) return direction === 1 ? matches[0]! : matches[matches.length - 1]!
  const next = (index + direction + matches.length) % matches.length
  return matches[next]!
}

/** What an empty result says: how many pages were searched, so "not found" is never vague. */
export function emptyResultLabel(pagesSearched: number): string {
  return pagesSearched === 1 ? 'No matches on this page' : `No matches in ${pagesSearched} pages`
}

/** One-based position of a match among all matches, for the toolbar counter. */
export function matchCounter(matches: readonly SearchMatch[], at: SearchMatch | null): string {
  if (matches.length === 0) return '0'
  const index = at ? matches.findIndex((m) => m.page === at.page && m.start === at.start) : -1
  return `${index === -1 ? 1 : index + 1} of ${matches.length}`
}
