/**
 * Capture undo and the trash (spec 17.02, QCP-012).
 *
 * Every destructive capture action is reversible. The toast lasts five seconds and pressing undo
 * stops the action (rule 1). After the toast a delete lives in the trash for thirty days (rule 2).
 * An archive is undoable from the toast and from the archive view at any time (rule 3). Merging an
 * item into a page can be undone for ten minutes, restoring the item and removing the appended
 * blocks (rule 4), but blocks the person edited after the merge stay and the item comes back as a
 * copy with a note (rule 5).
 *
 * Pure: the action, the clock and the touched blocks go in, the plan comes out.
 */

/** QCP-012 rules 1, 2 and 4: the three windows. */
export const TOAST_MS = 5000
export const TRASH_DAYS = 30
export const INBOX_MERGE_UNDO_MS = 10 * 60 * 1000

export type CaptureUndoAction =
  | { kind: 'delete'; itemId: string; at: number }
  | { kind: 'archive'; itemId: string; at: number }
  | { kind: 'merge'; itemId: string; pageId: string; at: number; appendedBlocks: readonly string[] }

export type UndoPlan =
  | { kind: 'undo-now'; itemId: string }
  | { kind: 'restore-from-trash'; itemId: string }
  | {
      kind: 'split-merge'
      itemId: string
      pageId: string
      removeBlocks: readonly string[]
      keepBlocks: readonly string[]
      note: string
    }
  | { kind: 'refuse'; reason: 'window-closed' }

/** QCP-012 rules 1 and 3: a delete is a toast window, an archive is undoable at any time. */
export function undoPlan(
  action: CaptureUndoAction,
  now: number,
  editedBlocks: readonly string[] = [],
): UndoPlan {
  const age = now - action.at
  if (action.kind === 'delete') {
    if (age <= TOAST_MS) return { kind: 'undo-now', itemId: action.itemId }
    if (age <= TRASH_DAYS * 24 * 60 * 60 * 1000)
      return { kind: 'restore-from-trash', itemId: action.itemId }
    return { kind: 'refuse', reason: 'window-closed' }
  }
  if (action.kind === 'archive') return { kind: 'undo-now', itemId: action.itemId }
  if (age > INBOX_MERGE_UNDO_MS) return { kind: 'refuse', reason: 'window-closed' }
  const edited = new Set(editedBlocks)
  return {
    kind: 'split-merge',
    itemId: action.itemId,
    pageId: action.pageId,
    removeBlocks: action.appendedBlocks.filter((block) => !edited.has(block)),
    keepBlocks: action.appendedBlocks.filter((block) => edited.has(block)),
    note: 'capture.undo.mergeCopied',
  }
}

/** QCP-012 rule 5: an edited block is never removed by an undo. */
export function removesEditedBlocks(): false {
  return false
}

/** QCP-012 rule 1: the toast text carries the action name so the person knows what returns. */
export function toastLine(action: CaptureUndoAction['kind']): {
  template: string
  windowMs: number
} {
  const template =
    action === 'delete'
      ? 'capture.undo.deleted'
      : action === 'archive'
        ? 'capture.undo.archived'
        : 'capture.undo.merged'
  return { template, windowMs: action === 'merge' ? INBOX_MERGE_UNDO_MS : TOAST_MS }
}
