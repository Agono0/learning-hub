/**
 * Split view reading and notes (spec 18/23 BMK-008).
 *
 * The document and a notes pane side by side, with the pane showing the notes of the pages on screen. A note
 * typed in the pane is anchored to the reader's selection, so it stays with those words. On a narrow screen the
 * two become tabs, because two columns of text on a phone is neither. Focus runs document first, then pane, and
 * the choice is remembered per device rather than per document.
 */

export const SPLIT_MIN_WIDTH = 900

export type SplitMode = 'split' | 'tabs'
export type PaneSide = 'left' | 'right'

export function splitMode(widthPx: number): SplitMode {
  return widthPx >= SPLIT_MIN_WIDTH ? 'split' : 'tabs'
}

/** The pane mirrors the document by default: notes sit on the far side from where reading starts. */
export function paneSide(direction: 'ltr' | 'rtl', preference?: PaneSide | null): PaneSide {
  if (preference === 'left' || preference === 'right') return preference
  return direction === 'rtl' ? 'left' : 'right'
}

/** Focus order: the document, then the pane. Never the other way round. */
export const SPLIT_FOCUS_ORDER = ['document', 'pane'] as const

export interface PaneNote {
  id: string
  page: number
  text: string
  /** Character range in the page text when the note was made from a selection. */
  anchor?: { start: number; end: number; quote: string }
}

/** The notes of the pages on screen, in page order. */
export function notesForPages(notes: readonly PaneNote[], pages: readonly number[]): PaneNote[] {
  const wanted = new Set(pages)
  return notes
    .filter((n) => wanted.has(n.page))
    .sort((a, b) => a.page - b.page || a.id.localeCompare(b.id))
}

/** A note typed in the pane belongs to the reader's selection, not to the page as a whole. */
export function anchorNoteToSelection(
  note: PaneNote,
  selection: { start: number; end: number; quote: string },
): PaneNote {
  if (selection.end <= selection.start || selection.quote.trim() === '') return note
  return { ...note, anchor: { ...selection } }
}

export interface SplitPref {
  deviceId: string
  mode: SplitMode
  side: PaneSide
}

export function readSplitPref(prefs: readonly SplitPref[], deviceId: string): SplitPref | null {
  return prefs.find((p) => p.deviceId === deviceId) ?? null
}

export function writeSplitPref(prefs: readonly SplitPref[], pref: SplitPref): SplitPref[] {
  const rest = prefs.filter((p) => p.deviceId !== pref.deviceId)
  return [...rest, pref]
}
