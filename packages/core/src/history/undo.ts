/**
 * Bounded undo stack for canvas-style editors (VRS-006).
 *
 * The stack holds snapshots oldest first; the last entry is the current state.
 * Keeping the starting state in the list means undo is unavailable when only
 * that state is left. The depth counts undo steps, so the stack keeps at most
 * `UNDO_DEPTH + 1` entries: the current state plus 20 earlier ones.
 *
 * Clearing a canvas is a new snapshot pushed with `pushUndoState`, not a reset
 * of the stack, so the clear itself can be undone.
 *
 * This module is the pure rule set. The InkPad wiring (apps/web/src/ui/InkPad.tsx)
 * waits for PR #1368, which also edits that file.
 */

/** Undo steps kept per editor session (matches the stroke history of InkPad). */
export const UNDO_DEPTH = 20

export interface UndoStack<T> {
  readonly entries: readonly T[]
  readonly depth: number
}

/** Start a stack with one state (the starting state of the editor). */
export function createUndoStack<T>(initial: T, depth: number = UNDO_DEPTH): UndoStack<T> {
  return { entries: [initial], depth: normaliseDepth(depth) }
}

/**
 * Add a new current state. Older entries beyond the depth are dropped, oldest
 * first. Returns a new stack; the input is not changed.
 */
export function pushUndoState<T>(stack: UndoStack<T>, next: T): UndoStack<T> {
  const keep = stack.depth + 1
  const entries = [...stack.entries, next]
  const trimmed = entries.length > keep ? entries.slice(entries.length - keep) : entries
  return { entries: trimmed, depth: stack.depth }
}

/** The current state, or undefined if the stack is empty. */
export function currentUndoState<T>(stack: UndoStack<T>): T | undefined {
  return stack.entries[stack.entries.length - 1]
}

/** True when there is an earlier state to return to. */
export function canUndo<T>(stack: UndoStack<T>): boolean {
  return stack.entries.length > 1
}

/**
 * Step back one state. Returns the same stack when undo is not available, so
 * callers can compare references to see whether anything changed.
 */
export function undoState<T>(stack: UndoStack<T>): UndoStack<T> {
  if (!canUndo(stack)) return stack
  return { entries: stack.entries.slice(0, -1), depth: stack.depth }
}

/**
 * Estimated memory of one full-canvas snapshot, in bytes: device pixels times
 * four bytes (RGBA). A 600 by 280 CSS pad at device pixel ratio 3 is 1800 by
 * 840 pixels, about 6 MB, so 21 snapshots are about 127 MB; that is why the
 * depth stays at 20 and large pads should use stroke lists instead (VRS-006).
 */
export function snapshotBytes(cssWidth: number, cssHeight: number, dpr: number): number {
  const ratio = Number.isFinite(dpr) && dpr > 0 ? dpr : 1
  const pixelWidth = Math.round(cssWidth * ratio)
  const pixelHeight = Math.round(cssHeight * ratio)
  return pixelWidth * pixelHeight * 4
}

function normaliseDepth(depth: number): number {
  if (!Number.isFinite(depth)) return UNDO_DEPTH
  return Math.max(1, Math.floor(depth))
}
