/**
 * Learning HUB — list navigation and selection by keyboard (KLM-002).
 *
 * One model for every list: arrows move, space toggles, shift extends a range,
 * Mod+A selects all, Home and End jump, and typing letters jumps to the next
 * row that starts with them. The selection is announced as a count, so a
 * keyboard user hears what a pointer user sees.
 *
 * Owner note: the key names come from the existing shortcut layer
 * (`packages/core/src/platform-input/shortcuts.ts`); this module owns the
 * selection state machine, not the bindings.
 */

export type ListKey =
  | 'ArrowDown'
  | 'ArrowUp'
  | 'Home'
  | 'End'
  | 'Space'
  | 'Shift+ArrowDown'
  | 'Shift+ArrowUp'
  | 'Mod+A'
  | 'Escape'
  | 'BulkMenu'

export interface ListState {
  /** Focused row index, or -1 when nothing is focused. */
  cursor: number
  /** Selected row ids, in the order they were selected. */
  selected: readonly string[]
  /** Anchor a shift range extends from. */
  anchor: number
}

export const EMPTY_LIST_STATE: ListState = { cursor: -1, selected: [], anchor: -1 }

export interface ListResult {
  state: ListState
  /** Catalog key for the announcement, or undefined when nothing is said. */
  announceKey?: string
  /** Selection count, so a caller can put it in the live region. */
  count: number
}

function clamp(index: number, length: number): number {
  if (length === 0) return -1
  return Math.max(0, Math.min(index, length - 1))
}

function rangeIds(ids: readonly string[], from: number, to: number): string[] {
  const start = Math.min(from, to)
  const end = Math.max(from, to)
  return ids.slice(start, end + 1)
}

/**
 * Applies one key. `ids` is the row order the list renders, so a range follows
 * what the reader sees rather than a stale index.
 */
export function applyListKey(state: ListState, key: ListKey, ids: readonly string[]): ListResult {
  const length = ids.length
  switch (key) {
    case 'ArrowDown': {
      const cursor = clamp(state.cursor + 1, length)
      return { state: { ...state, cursor, anchor: cursor }, count: state.selected.length }
    }
    case 'ArrowUp': {
      const cursor = clamp(state.cursor - 1, length)
      return { state: { ...state, cursor, anchor: cursor }, count: state.selected.length }
    }
    case 'Home': {
      const cursor = clamp(0, length)
      return { state: { ...state, cursor, anchor: cursor }, count: state.selected.length }
    }
    case 'End': {
      const cursor = clamp(length - 1, length)
      return { state: { ...state, cursor, anchor: cursor }, count: state.selected.length }
    }
    case 'Space': {
      const id = ids[state.cursor]
      if (id === undefined) return { state, count: state.selected.length }
      const selected = state.selected.includes(id)
        ? state.selected.filter((s) => s !== id)
        : [...state.selected, id]
      return {
        state: { ...state, selected, anchor: state.cursor },
        announceKey: 'klm.list.selected',
        count: selected.length,
      }
    }
    case 'Shift+ArrowDown':
    case 'Shift+ArrowUp': {
      const step = key === 'Shift+ArrowDown' ? 1 : -1
      const cursor = clamp(state.cursor + step, length)
      const anchor = state.anchor < 0 ? state.cursor : state.anchor
      const range = rangeIds(ids, anchor, cursor)
      const selected = [...new Set([...state.selected, ...range])]
      return {
        state: { ...state, cursor, anchor, selected },
        announceKey: 'klm.list.selected',
        count: selected.length,
      }
    }
    case 'Mod+A': {
      return {
        state: { ...state, selected: [...ids], anchor: 0 },
        announceKey: 'klm.list.allSelected',
        count: ids.length,
      }
    }
    case 'Escape': {
      return { state: { ...state, selected: [] }, announceKey: 'klm.list.cleared', count: 0 }
    }
    case 'BulkMenu': {
      return {
        state,
        announceKey: state.selected.length > 0 ? 'klm.list.bulkMenu' : 'klm.list.bulkMenuEmpty',
        count: state.selected.length,
      }
    }
    default:
      return { state, count: state.selected.length }
  }
}

/**
 * Type ahead: the first row at or after the cursor whose text starts with the
 * typed letters, wrapping once. Matching is case-insensitive.
 */
export function typeAhead(
  rows: readonly { id: string; text: string }[],
  query: string,
  from = 0,
): number {
  const needle = query.trim().toLowerCase()
  if (!needle || rows.length === 0) return -1
  for (let offset = 0; offset < rows.length; offset++) {
    const index = (from + offset) % rows.length
    const row = rows[index]
    if (row && row.text.toLowerCase().startsWith(needle)) return index
  }
  return -1
}
