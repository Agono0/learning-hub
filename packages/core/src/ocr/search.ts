/**
 * Document search across native and recognized text (spec 18/15 TLR-004).
 *
 * Hits from both kinds of layer come back together, grouped by page in page order with a count per
 * page (rule 1), and a hit from recognized text carries its confidence band (rule 2). A query
 * shorter than three characters returns a hint rather than a full scan (rule 8), and a document with
 * no text layer at all says it has no text yet, which is TLR-001's sentence rather than "no match"
 * (rule 6).
 *
 * Folding is `foldForSearch` from `pdf/search.ts`, the shared normalizer the reader already uses: it
 * keeps one character per input character, so an offset found in the folded text is an offset in the
 * original and an Arabic match is drawn on the text as it was written (rule 7).
 */

import { foldForSearch } from '../pdf/search'
import type { PageTextLayer } from './layer'
import { bandFor, type ConfidenceBand } from './quality'

/** Rule 8: a query under this many characters is a hint, not a search. */
export const MIN_QUERY_CHARS = 3

export interface SearchHit {
  pageId: string
  kind: PageTextLayer['kind']
  /** Rule 2: the band, present only on a recognized hit. */
  band?: ConfidenceBand
  /** Rule 3: one line of context around the match. */
  context: string
  /** Where the match starts in the page's own text, so the reader can jump to it (rule 4). */
  offset: number
  /** Where the match sits inside `context`, so the reader marks it without searching again. */
  matchStart: number
  matchLength: number
}

export interface PageHits {
  pageId: string
  hits: SearchHit[]
  /** Rule 1: the count the group header shows. */
  count: number
}

export type SearchResult =
  | { status: 'too-short'; minimum: number }
  | { status: 'no-text-yet' }
  | { status: 'ok'; groups: PageHits[]; total: number }

/** Rule 3: the line around a match, cut at the newline it sits in. */
export function contextLine(
  text: string,
  index: number,
  length: number,
): { context: string; matchStart: number; matchLength: number } {
  const before = text.lastIndexOf('\n', Math.max(0, index - 1))
  const after = text.indexOf('\n', index + length)
  const lineStart = before === -1 ? 0 : before + 1
  const lineEnd = after === -1 ? text.length : after
  return {
    context: text.slice(lineStart, lineEnd),
    matchStart: index - lineStart,
    matchLength: length,
  }
}

/**
 * Rule 7: how many characters of the original text the match covers. `foldForSearch` keeps one
 * character per input character but may delete one, so the folded length is not the length on the
 * page; this walks the original and counts what the needle consumed.
 */
function originalSpan(text: string, start: number, foldedLength: number): number {
  let consumed = 0
  let index = start
  while (index < text.length && consumed < foldedLength) {
    consumed += foldForSearch(text[index]!).length
    index += 1
  }
  return index - start
}

/**
 * Rules 1, 2, 6, 7 and 8: search every layer at once. The layers are taken in the order the caller
 * gives them, which is page order, and an empty document is "no text yet" rather than "no match".
 */
export function searchLayers(layers: readonly PageTextLayer[], query: string): SearchResult {
  const trimmed = query.trim()
  if (trimmed.length < MIN_QUERY_CHARS) return { status: 'too-short', minimum: MIN_QUERY_CHARS }
  const searchable = layers.filter((l) => l.text.trim().length > 0)
  if (searchable.length === 0) return { status: 'no-text-yet' }

  const needle = foldForSearch(trimmed)
  const groups: PageHits[] = []
  for (const layer of searchable) {
    const hay = foldForSearch(layer.text)
    const hits: SearchHit[] = []
    let from = 0
    while (needle.length > 0) {
      const at = hay.indexOf(needle, from)
      if (at === -1) break
      hits.push({
        pageId: layer.pageId,
        kind: layer.kind,
        ...(layer.kind === 'recognized' ? { band: bandFor(layer.confidence) } : {}),
        offset: at,
        ...contextLine(layer.text, at, originalSpan(layer.text, at, needle.length)),
      })
      from = at + needle.length
    }
    if (hits.length > 0) groups.push({ pageId: layer.pageId, hits, count: hits.length })
  }
  return { status: 'ok', groups, total: groups.reduce((sum, g) => sum + g.count, 0) }
}
