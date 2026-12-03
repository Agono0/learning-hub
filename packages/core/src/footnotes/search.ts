/**
 * FTR-006: search inside footnotes. A hit says it is a footnote, so a result is
 * never mistaken for body text, and it carries the marker to jump to.
 */
import { foldArabicWithMap } from '../i18n/arabic-text'
import type { FootnoteDocument } from './types'

export interface FootnoteHit {
  label: string
  /** The note text with the hit ranges on the original characters. */
  text: string
  ranges: [number, number][]
  /** Where the marker sits in the body, for the jump. */
  markerAt: number | null
  /** Always present: the result row says this hit is a footnote. */
  kind: 'footnote'
  kindKey: 'footnotes.hit.kind'
}

export interface FootnoteSearch {
  hits: FootnoteHit[]
  count: number
  emptyKey?: 'footnotes.search.empty'
}

export function searchFootnotes(doc: FootnoteDocument, query: string): FootnoteSearch {
  const needle = foldArabicWithMap(query.trim()).text
  if (!needle) return { hits: [], count: 0 }
  const markerAt = new Map<string, number>()
  for (const marker of doc.markers)
    if (!markerAt.has(marker.label)) markerAt.set(marker.label, marker.at)
  const hits: FootnoteHit[] = []
  for (const note of doc.notes) {
    const folded = foldArabicWithMap(note.text)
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
    if (ranges.length === 0) continue
    hits.push({
      label: note.label,
      text: note.text,
      ranges,
      markerAt: markerAt.get(note.label) ?? null,
      kind: 'footnote',
      kindKey: 'footnotes.hit.kind',
    })
  }
  return hits.length > 0
    ? { hits, count: hits.length }
    : { hits, count: 0, emptyKey: 'footnotes.search.empty' }
}
