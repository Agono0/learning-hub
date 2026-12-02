/**
 * FTR-005: footnotes in notes the reader writes. Numbering follows the order of
 * the markers in the text, so moving a paragraph renumbers without renumbering
 * by hand, and deleting a marker drops its note.
 */
import type { Footnote, FootnoteMarker } from './types'
import { findMarkers } from './parse'

export interface NoteFootnote {
  label: string
  text: string
}

/** Renumber from one in the order the markers appear, keeping the text with its marker. */
export function renumber(body: string, notes: Map<string, string>): NoteFootnote[] {
  const markers: FootnoteMarker[] = findMarkers(body)
  const seen = new Set<string>()
  const out: NoteFootnote[] = []
  for (const marker of markers) {
    if (seen.has(marker.label)) continue
    seen.add(marker.label)
    const text = notes.get(marker.label)
    if (text === undefined) continue
    out.push({ label: String(out.length + 1), text })
  }
  return out
}

/** FTR-005 rule 3: export as Markdown footnotes, with the labels the note carries. */
export function toMarkdownFootnotes(notes: NoteFootnote[]): string {
  return notes.map((note) => `[^${note.label}]: ${note.text}`).join('\n')
}

/** FTR-005 rule 4: deleting a marker takes its note with it and leaves the rest numbered. */
export function afterDeletingMarker(
  body: string,
  label: string,
  notes: Map<string, string>,
): NoteFootnote[] {
  const cleaned = new Map(notes)
  cleaned.delete(label)
  return renumber(body, cleaned)
}

/** FTR-005 rule 1: the next label a new marker gets, which is one past the highest. */
export function nextLabel(body: string): string {
  const numbers = findMarkers(body)
    .map((m) => Number(m.label))
    .filter((n) => Number.isInteger(n) && n > 0)
  return String((numbers.length > 0 ? Math.max(...numbers) : 0) + 1)
}
