/**
 * Hints on first use (spec 18/49 WLC-002). A hint appears once per control. The reader can dismiss
 * one, turn them all off for good, and bring them back from settings. There are at most six, and none
 * shows in exam mode.
 */
export const HINT_IDS = ['select', 'note', 'bookmark', 'ink', 'tools', 'search'] as const
export type HintId = (typeof HINT_IDS)[number]
/** Rule 1. */
export const MAX_HINTS = 6

export interface HintState {
  dismissed: HintId[]
  /** Rule 2: "never again". */
  off: boolean
}

export const EMPTY_HINTS: HintState = { dismissed: [], off: false }

export function cleanHints(raw: unknown): HintState {
  if (!raw || typeof raw !== 'object') return { dismissed: [], off: false }
  const r = raw as { dismissed?: unknown; off?: unknown }
  const dismissed = Array.isArray(r.dismissed)
    ? HINT_IDS.filter((id) => (r.dismissed as unknown[]).includes(id))
    : []
  return { dismissed, off: r.off === true }
}

/** Rules 1 and 5: the hint for a control, or null when it was seen, switched off or an exam is on. */
export function hintFor(state: HintState, id: HintId, examMode: boolean): HintId | null {
  if (examMode || state.off) return null
  if (!HINT_IDS.includes(id) || state.dismissed.includes(id)) return null
  return id
}

export function dismissHint(state: HintState, id: HintId): HintState {
  return state.dismissed.includes(id) ? state : { ...state, dismissed: [...state.dismissed, id] }
}

/** Rule 2: dismiss and never again. */
export function turnHintsOff(state: HintState): HintState {
  return { ...state, off: true }
}

/** Rule 3: settings bring every hint back. */
export function resetHints(): HintState {
  return { dismissed: [], off: false }
}
