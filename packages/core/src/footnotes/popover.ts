/**
 * Footnote popovers (spec 18/47 FTR-001).
 *
 * A marker is a button. Tapping it opens the note where the reader is, and closing it puts the reader back at the
 * marker rather than at the top of the page, because a note read and dismissed should cost nothing. The popover is
 * reachable from the keyboard on the same keys a button uses, a long note scrolls inside its own box instead of
 * pushing the page, and a screen reader is given the note's text, not its label.
 */

export type NoteFormat = 'epub' | 'web'

export interface NoteTarget {
  id: string
  /** The label the book printed, which may be Arabic-Indic digits or a word. */
  label: string
  text: string
  format: NoteFormat
}

export interface MarkerPosition {
  chapterId: string
  offset: number
}

export interface PopoverState {
  target: NoteTarget
  /** Where the reader was when the note was opened, so closing can return there. */
  returnTo: MarkerPosition
  focus: 'popover' | 'marker'
}

export const POPOVER_KEYS = ['Enter', ' ', 'Escape'] as const

/** Enter and space open, Escape closes. Anything else is left to the page. */
export function popoverKeyAction(key: string): 'open' | 'close' | 'none' {
  if (key === 'Enter' || key === ' ') return 'open'
  if (key === 'Escape') return 'close'
  return 'none'
}

export function openPopover(target: NoteTarget, marker: MarkerPosition): PopoverState {
  return { target, returnTo: marker, focus: 'popover' }
}

/** Closing returns focus to the marker and the reader to the spot the note was opened from. */
export function closePopover(state: PopoverState): {
  focus: 'marker'
  returnTo: MarkerPosition
} {
  return { focus: 'marker', returnTo: state.returnTo }
}

export const POPOVER_MAX_LINES = 6

/** A long note scrolls inside the popover; a short one does not get a scrollbar it does not need. */
export function isScrollable(text: string, maxLines = POPOVER_MAX_LINES): boolean {
  const lines = text.split('\n').length
  if (lines > maxLines) return true
  return text.length > maxLines * 60
}

/** What a screen reader is given: the note's own text, with the marker's label as its name. */
export function screenReaderLabel(target: NoteTarget): { name: string; text: string } {
  return { name: target.label, text: target.text }
}

/** A note with no text is not an empty popover: it is a broken note and says so. */
export function emptyNoteNotice(
  target: NoteTarget,
): { key: 'l6.footnotes.empty'; label: string } | null {
  return target.text.trim() === '' ? { key: 'l6.footnotes.empty', label: target.label } : null
}
