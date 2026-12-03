/**
 * QTA-007: search quotes by text, comment, source and tag, with the app's Arabic
 * folding, and filters that combine rather than replace each other.
 */
import { foldArabicWithMap } from '../i18n/arabic-text'
import type { Quote } from './types'

export interface QuoteFilter {
  query?: string
  collectionId?: string
  tag?: string
  /** Only quotes whose source is this document. */
  docId?: string
  /** Only quotes the source no longer matches (QTA-006). */
  staleOnly?: boolean
}

export interface QuoteHit {
  id: string
  text: string
  /** Ranges on the original text for the words matched. */
  ranges: [number, number][]
  /** True when the match was in the comment rather than the quote. */
  inComment: boolean
}

export interface QuoteSearch {
  hits: QuoteHit[]
  count: number
  emptyKey?: 'quotes.search.empty'
}

function rangesIn(text: string, needle: string): [number, number][] {
  if (!needle) return []
  const folded = foldArabicWithMap(text)
  const ranges: [number, number][] = []
  let from = 0
  for (;;) {
    const at = folded.text.indexOf(needle, from)
    if (at < 0) break
    const start = folded.map[at] ?? 0
    const end = (folded.map[at + needle.length - 1] ?? start) + 1
    ranges.push([start, end])
    from = at + needle.length
  }
  return ranges
}

export function searchQuotes(quotes: Quote[], filter: QuoteFilter = {}): QuoteSearch {
  const needle = foldArabicWithMap((filter.query ?? '').trim()).text
  const filtered = quotes
    .filter((q) => (filter.collectionId ? q.collectionIds.includes(filter.collectionId) : true))
    .filter((q) => (filter.tag ? q.tags.includes(filter.tag) : true))
    .filter((q) => (filter.docId ? q.source.docId === filter.docId : true))
    .filter((q) => (filter.staleOnly ? q.stale === true : true))
    .filter((q) => {
      if (!needle) return true
      const haystacks = [q.text, q.comment ?? '', q.source.title ?? '', q.tags.join(' ')]
      return haystacks.some((h) => foldArabicWithMap(h).text.includes(needle))
    })
  const hits: QuoteHit[] = filtered.map((q) => {
    const inText = rangesIn(q.text, needle)
    const inComment =
      inText.length === 0 && needle.length > 0 && rangesIn(q.comment ?? '', needle).length > 0
    return { id: q.id, text: q.text, ranges: inText, inComment }
  })
  return hits.length > 0
    ? { hits, count: hits.length }
    : { hits, count: 0, emptyKey: 'quotes.search.empty' }
}
