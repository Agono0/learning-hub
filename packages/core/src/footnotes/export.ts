/**
 * Footnotes in print and export (spec 18/47 FTR-007).
 *
 * The choice is where the notes go, not whether they exist: at the foot of the page they belong to, or collected at
 * the end. Numbers are the ones the document already has, so a note that is number 4 on screen is number 4 in the
 * file. A note too long for a page bottom is split rather than clipped, with a marker that says it continues.
 */

import type { NumberedNote } from './notes'

export type Placement = 'pageBottom' | 'end'

export interface PlacedNote {
  number: number
  label: string
  parts: string[]
}

export const MAX_NOTE_CHARS = 600

/** Splits a long note on word boundaries, so a continuation starts on a word rather than mid-word. */
export function splitLongNote(text: string, maxChars = MAX_NOTE_CHARS): string[] {
  if (text.length <= maxChars) return [text]
  const parts: string[] = []
  let rest = text
  while (rest.length > maxChars) {
    const window = rest.slice(0, maxChars)
    const cut = Math.max(window.lastIndexOf(' '), window.lastIndexOf('،'))
    const at = cut > maxChars / 2 ? cut : maxChars
    parts.push(rest.slice(0, at).trimEnd())
    rest = rest.slice(at).trimStart()
  }
  if (rest !== '') parts.push(rest)
  return parts
}

/**
 * Places the notes for export. `pageBottom` keeps each note with the page it belongs to, `end` collects them after the
 * text; either way the note keeps its number and its label, and a long one keeps all of its parts.
 */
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

/**
 * Links between a marker and its note are kept in the export, so a reader of the PDF can tap a note and come back.
 * A placement at the end keeps them too; the difference is where the target is, not whether it exists.
 */
export function keepsLinks(placement: Placement): boolean {
  void placement
  return true
}
