/**
 * Search inside footnotes (spec 18/47 FTR-006).
 *
 * A hit inside a note is labelled as a footnote hit and jumps to the marker, because a result that points at a note
 * has to say so before the reader taps it: the sentence they are looking for is not on the page, it is at the bottom
 * of it. Matching folds Arabic marks through the platform fold, and the count is the number of notes found, not the
 * number of times the word appears.
 */

import { normalizeArabic } from '../i18n/arabic-text'
import type { NumberedNote } from './notes'

export interface FootnoteHit {
  label: string
  number: number
  /** The sentence the query was found in, for the result row. */
  excerpt: string
  kind: 'footnote'
}

export interface SearchOptions {
  /** Include the note text in the search. Off means the notes are not searched at all. */
  includeNotes?: boolean
  limit?: number
}

/** Finds notes whose text matches, under the same fold as the rest of search. */
export function searchFootnotes(
  notes: readonly NumberedNote[],
  query: string,
  options: SearchOptions = {},
): FootnoteHit[] {
  if (options.includeNotes === false) return []
  const key = normalizeArabic(query)
  if (key === '') return []
  const hits: FootnoteHit[] = []
  for (const note of notes) {
    const text = note.body ?? ''
    const at = normalizeArabic(text).indexOf(key)
    if (at < 0) continue
    hits.push({
      label: note.label,
      number: note.number,
      excerpt: excerptAt(text, at),
      kind: 'footnote',
    })
    if (options.limit !== undefined && hits.length >= options.limit) break
  }
  return hits
}

function excerptAt(text: string, at: number, radius = 40): string {
  const from = Math.max(0, at - radius)
  const to = Math.min(text.length, at + radius)
  return `${from > 0 ? '…' : ''}${text.slice(from, to).trim()}${to < text.length ? '…' : ''}`
}

/** The label on the row, so a footnote hit is never mistaken for a hit in the body. */
export function hitLabel(hit: FootnoteHit): { key: 'l6.footnotes.hit'; number: number } {
  return { key: 'l6.footnotes.hit', number: hit.number }
}

/** Where the hit jumps: the marker with that label, or null when the marker is gone. */
export function jumpTarget(
  hit: FootnoteHit,
  markers: ReadonlyArray<{ label: string; chapterId: string; offset: number }>,
): { chapterId: string; offset: number } | null {
  const marker = markers.find((item) => item.label === hit.label)
  return marker ? { chapterId: marker.chapterId, offset: marker.offset } : null
}

/** The count line: notes found, not matches. */
export function hitCount(hits: readonly FootnoteHit[]): number {
  return new Set(hits.map((hit) => hit.label)).size
}
