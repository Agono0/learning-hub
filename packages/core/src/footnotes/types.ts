/**
 * Footnotes and references (spec area 47, FTR-001 to FTR-008): the markers in
 * the text, the notes they point at, the way back, and how a note is numbered.
 *
 * AS-BUILT: the reader showed footnote text as ordinary text, so a marker and its
 * note were unrelated strings. A marker is a number or a symbol in the body; a
 * note is the text that number refers to. Matching them is the whole job, and the
 * rule that matters is that a marker with no note is marked rather than dropped.
 */

export interface FootnoteMarker {
  /** The label as printed: a number, or a symbol such as a dagger. */
  label: string
  /** Character offset in the body text where the marker sits. */
  at: number
}

export interface Footnote {
  label: string
  text: string
  /** Character offset of the note text, for a jump back. */
  at: number
}

export type FootnoteStatus = 'linked' | 'missing'

export interface LinkedFootnote extends FootnoteMarker {
  status: FootnoteStatus
  /** The note this marker points at, when one was found. */
  note?: Footnote
}

export interface FootnoteDocument {
  body: string
  markers: LinkedFootnote[]
  notes: Footnote[]
  /** Markers with no note, counted so the reader can be told. */
  missing: number
  /** Notes with no marker: printed but never referenced. */
  orphanNotes: number
}

/** FTR-003 rule 1: the back stack holds ten jumps. */
export const BACK_STACK_DEPTH = 10
/** FTR-007 rule 4: a note longer than this is split rather than dropped by the page. */
export const FOOTNOTE_SPLIT_CHARS = 400
