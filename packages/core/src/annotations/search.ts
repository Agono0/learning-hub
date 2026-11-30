import { normalizeForSearch } from '../i18n/normalize'
import type { AnnotationRecord } from './types'

/** A matched span in the ORIGINAL text, half-open [start, end). */
export interface MatchRange {
  start: number
  end: number
}

export interface AnnotationHit {
  annotation: AnnotationRecord
  field: 'quote' | 'note' | 'title'
  /** Match ranges inside the field's original text. */
  ranges: MatchRange[]
  /** Short excerpt of the field around the first match, with the same ranges rebased to it. */
  snippet: { text: string; ranges: MatchRange[] }
  score: number
}

/**
 * Folds `text` for matching and remembers where each folded char came from, so a match in the
 * folded string can be marked in the original without breaking Arabic shaping (we cut on
 * original code unit boundaries of whole characters, never inside a cluster we folded away).
 */
function foldWithMap(text: string): { folded: string; origStart: number[]; origEnd: number[] } {
  let folded = ''
  const origStart: number[] = []
  const origEnd: number[] = []
  let i = 0
  for (const ch of text) {
    const end = i + ch.length
    const f = /\s/.test(ch) ? ' ' : normalizeForSearch(ch)
    for (const c of f) {
      if (c === ' ' && (folded === '' || folded.endsWith(' '))) continue
      folded += c
      origStart.push(i)
      origEnd.push(end)
    }
    i = end
  }
  return { folded, origStart, origEnd }
}

function rangesFor(text: string, terms: string[]): MatchRange[] {
  const { folded, origStart, origEnd } = foldWithMap(text)
  const found: MatchRange[] = []
  for (const t of terms) {
    let at = folded.indexOf(t)
    while (at !== -1) {
      found.push({ start: origStart[at]!, end: origEnd[at + t.length - 1]! })
      at = folded.indexOf(t, at + t.length)
    }
  }
  found.sort((a, b) => a.start - b.start || b.end - a.end)
  const merged: MatchRange[] = []
  for (const r of found) {
    const last = merged[merged.length - 1]
    if (last && r.start <= last.end) last.end = Math.max(last.end, r.end)
    else merged.push({ ...r })
  }
  return merged
}

const SNIPPET_RADIUS = 60

function snippetOf(text: string, ranges: MatchRange[]): AnnotationHit['snippet'] {
  if (!ranges.length) return { text: text.slice(0, SNIPPET_RADIUS * 2), ranges: [] }
  const first = ranges[0]!
  const from = Math.max(0, first.start - SNIPPET_RADIUS)
  const to = Math.min(text.length, first.end + SNIPPET_RADIUS)
  const prefix = from > 0 ? '…' : ''
  const suffix = to < text.length ? '…' : ''
  const shifted = ranges
    .filter((r) => r.start >= from && r.end <= to)
    .map((r) => ({ start: r.start - from + prefix.length, end: r.end - from + prefix.length }))
  return { text: prefix + text.slice(from, to) + suffix, ranges: shifted }
}

/** Query terms: folded, split on spaces, empty dropped. All terms must appear (AND). */
export function searchTerms(query: string): string[] {
  return normalizeForSearch(query).split(' ').filter(Boolean)
}

/**
 * ANN-011. Searches quote, note and source title with the shared Arabic and Latin folding
 * (ARB-001). A highlight is a hit when every term appears in at least one of its three fields.
 * Ranking: source recency first (last read, else added; newest first), then match quality
 * (quote over note over title, then more matches), then the newest highlight.
 */
export function searchAnnotations(
  rows: AnnotationRecord[],
  query: string,
  limit = 50,
): AnnotationHit[] {
  const terms = searchTerms(query)
  if (!terms.length) return []
  const hits: AnnotationHit[] = []
  for (const a of rows) {
    const fields: Array<[AnnotationHit['field'], string, number]> = [
      ['quote', a.text, 3],
      ['note', a.note ?? '', 2],
      ['title', a.sourceTitle, 1],
    ]
    const folded = fields.map(([, t]) => foldWithMap(t).folded)
    const allFound = terms.every((t) => folded.some((f) => f.includes(t)))
    if (!allFound) continue
    let best: AnnotationHit | null = null
    let quality = 0
    for (let idx = 0; idx < fields.length; idx++) {
      const [field, text, weight] = fields[idx]!
      const ranges = rangesFor(
        text,
        terms.filter((t) => folded[idx]!.includes(t)),
      )
      if (!ranges.length) continue
      quality += weight * ranges.length
      // The displayed field is the highest-weight one that matched (quote, then note, then title).
      if (!best || weight > weightOf(best.field)) {
        best = { annotation: a, field, ranges, snippet: snippetOf(text, ranges), score: 0 }
      }
    }
    if (best) hits.push({ ...best, score: quality })
  }
  const recency = (a: AnnotationRecord) => a.sourceLastReadAt ?? a.sourceAddedAt
  hits.sort(
    (x, y) =>
      recency(y.annotation).localeCompare(recency(x.annotation)) ||
      y.score - x.score ||
      y.annotation.createdAt.localeCompare(x.annotation.createdAt) ||
      y.annotation.id - x.annotation.id,
  )
  return hits.slice(0, limit)
}

function weightOf(field: AnnotationHit['field']): number {
  return field === 'quote' ? 3 : field === 'note' ? 2 : 1
}
