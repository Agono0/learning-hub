/** Undo and redo for edit mode (DSG-003.5): add, remove, move, resize and config change are all document
 * snapshots, so one stack covers them. Bounded, and a no-op edit never creates a step. */
import type { LayoutDoc } from './schema'

export const HISTORY_LIMIT = 100

export interface EditSession {
  /** The document as last saved; Discard restores it exactly. */
  saved: LayoutDoc
  past: LayoutDoc[]
  present: LayoutDoc
  future: LayoutDoc[]
}

export function startEdit(saved: LayoutDoc): EditSession {
  return { saved, past: [], present: saved, future: [] }
}

export function commit(s: EditSession, next: LayoutDoc): EditSession {
  if (JSON.stringify(next) === JSON.stringify(s.present)) return s
  return { ...s, past: [...s.past, s.present].slice(-HISTORY_LIMIT), present: next, future: [] }
}
export const canUndo = (s: EditSession) => s.past.length > 0
export const canRedo = (s: EditSession) => s.future.length > 0
export function undo(s: EditSession): EditSession {
  if (!s.past.length) return s
  const prev = s.past[s.past.length - 1]
  return { ...s, past: s.past.slice(0, -1), present: prev, future: [s.present, ...s.future] }
}
export function redo(s: EditSession): EditSession {
  if (!s.future.length) return s
  const [next, ...rest] = s.future
  return { ...s, past: [...s.past, s.present], present: next, future: rest }
}
export const discard = (s: EditSession): EditSession => startEdit(s.saved)
export const isDirty = (s: EditSession) => JSON.stringify(s.present) !== JSON.stringify(s.saved)
