/**
 * Document-level undo for the live-preview editor (spec 61.1, OBX-103).
 *
 * The active segment is a native textarea, and the browser's own undo stack dies
 * with that element every time the caret moves to another segment. This module
 * keeps one history of whole document strings instead, so Ctrl+Z steps back
 * across segments and across a structural edit (a merge or a split).
 *
 * Pure and DOM free: the editor owns the keyboard and the caret, this owns the
 * list. Entries store the document and the caret offset it was left at, so an
 * undo restores both.
 */

export interface HistoryEntry {
  /** The whole Markdown document at that step. */
  value: string
  /** Document offset of the caret when the step was recorded. */
  caret: number
}

export interface HistoryState {
  entries: HistoryEntry[]
  /** Index of the entry the document currently shows. */
  index: number
}

/** How many steps are kept. Older steps fall off the front. */
export const HISTORY_LIMIT = 200

export function createHistory(value: string, caret = 0): HistoryState {
  return { entries: [{ value, caret }], index: 0 }
}

/** The entry the document shows now. */
export function currentEntry(state: HistoryState): HistoryEntry {
  return state.entries[state.index] ?? { value: '', caret: 0 }
}

/**
 * Add a step. A redo tail is dropped, a step equal to the current one is ignored,
 * and the list is capped at `HISTORY_LIMIT`.
 */
export function pushHistory(state: HistoryState, entry: HistoryEntry): HistoryState {
  const now = currentEntry(state)
  if (now.value === entry.value) return state
  const kept = state.entries.slice(0, state.index + 1)
  kept.push(entry)
  const over = Math.max(0, kept.length - HISTORY_LIMIT)
  const entries = over > 0 ? kept.slice(over) : kept
  return { entries, index: entries.length - 1 }
}

/**
 * Replace the current step in place, used while a burst of typing coalesces into one undo step.
 * The first step of a document is never replaced, so undo always has somewhere to go back to.
 */
export function replaceCurrent(state: HistoryState, entry: HistoryEntry): HistoryState {
  if (state.index === 0) return pushHistory(state, entry)
  const entries = state.entries.slice()
  entries[state.index] = entry
  return { entries, index: state.index }
}

/** Step back one entry. Null when already at the oldest step. */
export function undoHistory(
  state: HistoryState,
): { state: HistoryState; entry: HistoryEntry } | null {
  if (state.index <= 0) return null
  const index = state.index - 1
  return { state: { entries: state.entries, index }, entry: state.entries[index]! }
}

/** Step forward one entry. Null when already at the newest step. */
export function redoHistory(
  state: HistoryState,
): { state: HistoryState; entry: HistoryEntry } | null {
  if (state.index >= state.entries.length - 1) return null
  const index = state.index + 1
  return { state: { entries: state.entries, index }, entry: state.entries[index]! }
}

/** True when a step back is possible. */
export function canUndo(state: HistoryState): boolean {
  return state.index > 0
}

/** True when a step forward is possible. */
export function canRedo(state: HistoryState): boolean {
  return state.index < state.entries.length - 1
}
