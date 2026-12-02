/**
 * Quote search and filters (spec 18.44 QTA-007). Text, source, tag and date, combined.
 */

import { findArabic, normalizeArabic } from '../i18n/arabic-text'
import { diffDayKeys } from '../time-prefs/zone'

export interface SearchableExcerpt {
  id: string
  text: string
  comment: string
  sourceId: string
  tags: readonly string[]
  /** Reader's local day the quote was made. */
  dayKey: string
}

export interface ExcerptFilter {
  text?: string
  sourceId?: string
  tag?: string
  /** Inclusive day-key range, both optional. */
  fromDayKey?: string
  toDayKey?: string
}

export interface SearchHit {
  id: string
  /** Rule 3: the matched range in the quote text, so the result can show it. */
  match: { start: number; end: number } | null
}

/**
 * Rule 2: every filter narrows the same list, and an empty filter matches everything.
 * Rule 4: text and tag comparisons go through the Arabic fold.
 */
export function searchExcerpts(
  excerpts: readonly SearchableExcerpt[],
  filter: ExcerptFilter,
): SearchHit[] {
  const text = filter.text?.trim() ?? ''
  const tag = filter.tag ? normalizeArabic(filter.tag.trim()) : ''
  const hits: SearchHit[] = []
  for (const excerpt of excerpts) {
    if (filter.sourceId && excerpt.sourceId !== filter.sourceId) continue
    if (tag && !excerpt.tags.some((t) => normalizeArabic(t) === tag)) continue
    if (filter.fromDayKey && diffDayKeys(filter.fromDayKey, excerpt.dayKey) < 0) continue
    if (filter.toDayKey && diffDayKeys(excerpt.dayKey, filter.toDayKey) < 0) continue
    if (text) {
      const inQuote = findArabic(excerpt.text, text)
      if (!inQuote && !normalizeArabic(excerpt.comment).includes(normalizeArabic(text))) continue
      hits.push({ id: excerpt.id, match: inQuote })
      continue
    }
    hits.push({ id: excerpt.id, match: null })
  }
  return hits
}
