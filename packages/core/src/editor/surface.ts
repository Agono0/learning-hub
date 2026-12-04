/**
 * What the editor surface does with the mixed-direction rules (spec 09 COL-1211 to COL-1214): the
 * pure decisions the block editor, the remote cursor overlay and the page text view call, so the
 * behavior is tested without a DOM and drawn by the components without a second copy of the rules.
 * Offsets that come in are UTF-16 positions from a text field; every offset that goes out to other
 * members is a code point count (COL-1211, COL-1214).
 */
import type { ResolvedDirection } from './direction'
import { resolveDirection } from './direction'
import { displayDigits, type DigitStyle } from './numerals'
import { showsLabel, labelSide, stackCursors } from './remote-cursor'
import { copyRange, splitVisualPieces, type VisualPiece } from './selection-bidi'
import { deleteAt, isDiacritic } from './shaping'

/** Code points before a UTF-16 index. */
export function codePointsBefore(text: string, utf16Index: number): number {
  return [...text.slice(0, Math.max(0, utf16Index))].length
}

/**
 * A Backspace or Delete that lands on a diacritic removes that mark alone and leaves its letter
 * (COL-1214). Returns null for every other key press, which the text field handles itself.
 */
export function deleteDiacritic(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  key: 'Backspace' | 'Delete',
): { value: string; caret: number } | null {
  if (selectionStart !== selectionEnd) return null
  const points = [...value]
  const at = codePointsBefore(value, selectionStart)
  const target = key === 'Backspace' ? at - 1 : at
  const character = points[target]
  if (character === undefined || !isDiacritic(character)) return null
  const next = deleteAt(value, target)
  return { value: next, caret: points.slice(0, target).join('').length }
}

/** What a copy or cut of a selection writes: the logical range, in reading order (COL-1212). */
export function copiedText(value: string, selectionStart: number, selectionEnd: number): string {
  return copyRange(value, {
    start: codePointsBefore(value, selectionStart),
    end: codePointsBefore(value, selectionEnd),
  })
}

/** The digits as a member chose to see them; `typed` shows the text exactly as stored (COL-1213). */
export function shownDigits(text: string, choice: 'typed' | DigitStyle): string {
  return choice === 'typed' ? text : displayDigits(text, choice)
}

export interface CursorInput {
  userId: string
  /** Code point offsets inside the row text. */
  anchor: number
  head: number
  movedAtMs: number
}

export interface CursorView {
  userId: string
  /** Pixels the label is moved so two cursors at one offset do not sit on each other. */
  dx: number
  /** The inline edge of the row the label sits on, in the direction of the interface. */
  side: 'start' | 'end'
  showLabel: boolean
  /** The selected range as one piece per direction run; empty for a bare caret. */
  pieces: VisualPiece[]
  length: number
}

/** The cursor overlay for one row, from the row's text and the clock. */
export function cursorViews(
  cursors: readonly CursorInput[],
  text: string,
  nowMs: number,
  uiDirection: ResolvedDirection,
): CursorView[] {
  const stacked = stackCursors(
    cursors.map((c) => ({ memberId: c.userId, offset: c.head, movedAtMs: c.movedAtMs })),
  )
  const textDirection = resolveDirection('auto', text, uiDirection)
  const length = [...text].length
  return cursors.map((c, index) => {
    // labelSide is relative to a left-to-right interface; a right-to-left one mirrors it.
    const base = labelSide(textDirection)
    const side = uiDirection === 'rtl' ? (base === 'start' ? 'end' : 'start') : base
    return {
      userId: c.userId,
      dx: stacked[index]!.dx,
      side,
      showLabel: showsLabel({ memberId: c.userId, offset: c.head, movedAtMs: c.movedAtMs }, nowMs),
      pieces:
        c.anchor === c.head
          ? []
          : splitVisualPieces(text, {
              start: Math.min(c.anchor, c.head),
              end: Math.max(c.anchor, c.head),
            }),
      length,
    }
  })
}
