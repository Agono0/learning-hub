/**
 * WDW-006: window state restores after a restart, per device, and a layout that
 * points at a document which is gone falls back to a clean one instead of
 * showing an empty pane with no explanation.
 */
import type { Side, SplitState } from './split'

export interface WindowState {
  deviceId: string
  split: SplitState
  linkMode: 'off' | 'page' | 'heading'
}

export interface SavedWindowState extends WindowState {
  savedAt: string
}

/** The state for one device, or a clean one. A second device never overwrites the first. */
export function saveWindowState(
  states: SavedWindowState[],
  next: WindowState,
  now: string,
): SavedWindowState[] {
  const entry: SavedWindowState = { ...next, savedAt: now }
  const rest = states.filter((s) => s.deviceId !== next.deviceId)
  return [entry, ...rest]
}

export function loadWindowState(states: SavedWindowState[], deviceId: string): WindowState | null {
  return states.find((s) => s.deviceId === deviceId) ?? null
}

export interface RestoreResult {
  split: SplitState
  linkMode: 'off' | 'page' | 'heading'
  /** Panes that pointed at a document that no longer exists. */
  droppedSides: Side[]
}

export function restoreWindow(saved: WindowState, existingDocumentIds: string[]): RestoreResult {
  const known = new Set(existingDocumentIds)
  const droppedSides: Side[] = []
  const split: SplitState = { ...saved.split, focused: saved.split.focused }
  for (const side of ['left', 'right'] as Side[]) {
    const pane = split[side]
    if (pane && !known.has(pane.documentId)) {
      ;(split as unknown as Record<string, unknown>)[side] = null
      droppedSides.push(side)
    }
  }
  if (!split.left && split.right) split.focused = 'right'
  if (!split.right && split.left) split.focused = 'left'
  return {
    split: { ...split, focused: split.focused },
    // Linking with nothing to link to is a control that does nothing.
    linkMode: droppedSides.length > 0 ? 'off' : saved.linkMode,
    droppedSides,
  }
}
