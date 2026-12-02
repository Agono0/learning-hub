/**
 * FTR-001 and FTR-008: find the markers and the notes in a document and match
 * them by label. A marker with no note keeps its place in the body and is marked
 * `missing` (FTR-002 rule 4), because a broken reference is information the reader
 * needs, not a thing to hide.
 */
import type { Footnote, FootnoteDocument, FootnoteMarker, LinkedFootnote } from './types'

/** A superscript number or a symbol in the body: `[1]`, `[^1]`, `1`, `*`. */
const MARKER_PATTERNS = [
  /\[(\d{1,3})\]/g,
  /\[\^([^\]]{1,16})\]/g,
  // A symbol marker attaches to the word it follows (`word*`), so there is no
  // lookbehind here; it must not be followed by a letter, which keeps `*word*`
  // emphasis out of the marker list.
  /([*†‡§]{1,3})(?![\w*])/g,
]

/** A note line: `[1] text`, `[^1]: text`, `1. text`. */
// A note line may be `[1] text`, `[^1]: text`, `[1]: text` or `1. text`.
const NOTE_LINE = /^\s*(?:\[(\d{1,3})\]|\[\^([^\]]{1,16})\]|(\d{1,3})[.)]):?\s+(\S.*)$/

export function findMarkers(body: string): FootnoteMarker[] {
  const found: FootnoteMarker[] = []
  const taken = new Set<number>()
  for (const pattern of MARKER_PATTERNS) {
    pattern.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = pattern.exec(body)) !== null) {
      const at = match.index
      // One marker per offset: the bracket form wins over the bare digit inside it.
      if (taken.has(at)) continue
      taken.add(at)
      found.push({ label: (match[1] ?? '').trim(), at })
    }
  }
  return found.sort((a, b) => a.at - b.at)
}

export function findNotes(text: string): Footnote[] {
  const notes: Footnote[] = []
  let offset = 0
  for (const line of text.split('\n')) {
    const match = NOTE_LINE.exec(line)
    if (match) {
      const label = (match[1] ?? match[2] ?? match[3] ?? '').trim()
      const body = (match[4] ?? '').trim()
      if (label && body) notes.push({ label, text: body, at: offset + line.indexOf(body) })
    }
    offset += line.length + 1
  }
  return notes
}

export function readFootnotes(body: string, noteText: string): FootnoteDocument {
  const markers = findMarkers(body)
  const notes = findNotes(noteText)
  const byLabel = new Map<string, Footnote>()
  for (const note of notes) if (!byLabel.has(note.label)) byLabel.set(note.label, note)
  const used = new Set<string>()
  const linked: LinkedFootnote[] = markers.map((marker) => {
    const note = byLabel.get(marker.label)
    if (note) used.add(marker.label)
    return note ? { ...marker, status: 'linked', note } : { ...marker, status: 'missing' }
  })
  return {
    body,
    markers: linked,
    notes,
    missing: linked.filter((m) => m.status === 'missing').length,
    orphanNotes: notes.filter((n) => !used.has(n.label)).length,
  }
}

/** FTR-008 rule 2: on a well formed document every marker has a note. */
export function countsMatch(doc: FootnoteDocument): boolean {
  return doc.missing === 0 && doc.orphanNotes === 0 && doc.markers.length === doc.notes.length
}
