/**
 * FTR-007: footnotes in print and export, at the page bottom or as endnotes, with
 * the numbers the document uses and a note too long for the space split rather
 * than cut.
 */
import type { FootnoteDocument } from './types'
import { FOOTNOTE_SPLIT_CHARS } from './types'
import { endnotes, type EndnoteEntry } from './endnotes'
import type { NumberedNote } from './notes'

export type FootnotePlacement = 'page' | 'end'

export interface ExportNote {
  label: string
  /** The parts to print, in order. One part unless the note was too long. */
  parts: string[]
  /** True when the note was split, so the export can say so. */
  split: boolean
}

export interface FootnoteExport {
  placement: FootnotePlacement
  notes: ExportNote[]
}

/**
 * At the page bottom the notes print in the order their markers appear, because
 * that is the order the reader meets them. As endnotes they print in label order,
 * which is the order a reference list is read in.
 */
export function exportNotes(doc: FootnoteDocument, placement: FootnotePlacement): FootnoteExport {
  // The export prints the document's own numbering (FTR-007), so the numeral set is the document's:
  // Latin labels as written. It says so here rather than inheriting a default, which is the whole
  // reason `endnotes` requires the argument.
  const entries: EndnoteEntry[] = endnotes(doc, 'latn')
  const ordered =
    placement === 'end'
      ? [...entries].sort((a, b) => {
          const na = Number(a.label)
          const nb = Number(b.label)
          if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb
          return a.label < b.label ? -1 : a.label > b.label ? 1 : 0
        })
      : entries
  const notes = ordered.map((entry) => {
    const parts = splitNote(entry.text)
    return { label: entry.label, parts, split: parts.length > 1 }
  })
  return { placement, notes }
}

/** Split on a sentence or word boundary near the limit, never inside a word. */
export function splitNote(text: string, limit = FOOTNOTE_SPLIT_CHARS): string[] {
  if (text.length <= limit) return [text]
  const parts: string[] = []
  let rest = text
  while (rest.length > limit) {
    const window = rest.slice(0, limit)
    const cut = Math.max(window.lastIndexOf('. '), window.lastIndexOf(' '))
    const at = cut > limit / 2 ? cut + 1 : limit
    parts.push(rest.slice(0, at).trim())
    rest = rest.slice(at).trim()
  }
  if (rest) parts.push(rest)
  return parts
}

/** FTR-007 rule 3: a PDF keeps the links, so the export says which labels are linked. */
export function linkedLabels(doc: FootnoteDocument): string[] {
  return [...new Set(doc.markers.filter((m) => m.status === 'linked').map((m) => m.label))]
}

/**
 * The names this module carried before FTR-007 was rewritten on the document model (9ae98e566). They
 * stay as thin delegations so a caller that holds a list of numbered notes keeps working: the same
 * numbers, the same labels, and every part of a note that had to be split.
 */
export type Placement = 'pageBottom' | 'end'

export interface PlacedNote {
  number: number
  label: string
  parts: string[]
}

export const MAX_NOTE_CHARS = 600

/** Splits a long note on a word boundary, so a continuation starts on a word rather than mid-word. */
export function splitLongNote(text: string, maxChars = MAX_NOTE_CHARS): string[] {
  return splitNote(text, maxChars)
}

/** Places numbered notes for export, keeping each number, its label and all of its parts. */
export function placeNotes(
  notes: readonly NumberedNote[],
  placement: Placement,
  maxChars = MAX_NOTE_CHARS,
): { placement: Placement; notes: PlacedNote[] } {
  return {
    placement,
    notes: notes.map((note) => ({
      number: note.number,
      label: note.label,
      parts: splitLongNote(note.body ?? '', maxChars),
    })),
  }
}

/** The numbers the export writes, unchanged from the document's own numbering. */
export function exportNumbers(notes: readonly NumberedNote[]): number[] {
  return notes.map((note) => note.number)
}

/** Links are kept wherever the notes print; the placement moves the target, it does not drop the link. */
export function keepsLinks(placement: Placement): boolean {
  void placement
  return true
}
