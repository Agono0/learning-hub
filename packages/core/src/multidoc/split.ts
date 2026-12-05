/**
 * Side by side reading (spec area 62, WDW-001 and WDW-005). Two panes with
 * independent scroll, a focus that is explicit rather than implied, and a pair
 * memory so the reader comes back to the two documents they were comparing.
 */
export interface Pane {
  documentId: string
  /** Scroll offset in the document, in page fractions of its own length. */
  scroll: number
}

export type Side = 'left' | 'right'

export interface SplitState {
  left: Pane | null
  right: Pane | null
  focused: Side
}

export function emptySplit(): SplitState {
  return { left: null, right: null, focused: 'left' }
}

/** Opens a document on the focused side, or on the empty side if the focused one is taken. */
export function openPane(state: SplitState, documentId: string): SplitState {
  const pane: Pane = { documentId, scroll: 0 }
  if (state.focused === 'left') {
    if (!state.left) return { ...state, left: pane }
    if (!state.right) return { ...state, right: pane, focused: 'right' }
    return { ...state, left: pane }
  }
  if (!state.right) return { ...state, right: pane }
  if (!state.left) return { ...state, left: pane, focused: 'left' }
  return { ...state, right: pane }
}

/** WDW-001 rule 2: swap keeps each document's own scroll with it. */
export function swapPanes(state: SplitState): SplitState {
  return {
    ...state,
    left: state.right,
    right: state.left,
    focused: state.focused === 'left' ? 'right' : 'left',
  }
}

/** WDW-001 rule 4: closing the focused pane moves focus to the one that is left. */
export function closePane(state: SplitState, side: Side): SplitState {
  const next = { ...state, [side]: null } as SplitState
  const remaining: Side | null =
    side === 'left' ? (next.right ? 'right' : null) : next.left ? 'left' : null
  return { ...next, focused: remaining ?? (side === 'left' ? 'right' : 'left') }
}

export function focusPane(state: SplitState, side: Side): SplitState {
  return { ...state, focused: side }
}

/** Scroll is per pane: moving one never moves the other unless linking is on. */
export function scrollPane(state: SplitState, side: Side, scroll: number): SplitState {
  const clamped = Math.min(1, Math.max(0, scroll))
  const pane = state[side]
  if (!pane) return state
  return { ...state, [side]: { ...pane, scroll: clamped } } as SplitState
}

export interface DocumentPair {
  left: string
  right: string
}

/** WDW-001 rule 5: remember the pair, most recent first, without duplicates. */
export function rememberPair(
  pairs: DocumentPair[],
  pair: DocumentPair,
  limit = 10,
): DocumentPair[] {
  const key = (p: DocumentPair) => [p.left, p.right].sort().join('\u0000')
  const rest = pairs.filter((p) => key(p) !== key(pair))
  return [pair, ...rest].slice(0, Math.max(0, limit))
}
