/**
 * Learning HUB: undo rules (HIS-011, 012, 015, 016, 018). Entries are
 * independent and guarded against stale state. Bulk operations are one entry.
 * Toasts appear for destructive actions only.
 */

export const UNDO_DEPTH = 50
export const UNDO_MEMORY_BYTES = 2 * 1024 * 1024
export const UNDO_INLINE_MAX_BYTES = 256 * 1024
export const BULK_CHUNK = 1000

export interface UndoEntry {
  id: string
  bytes: number
  /** Larger payloads and deletes are held as a reference, not inline. */
  ref?: string
}

export interface UndoStack {
  entries: UndoEntry[]
  droppedOlder: boolean
}

/** Deletes and anything over 256 KB store a reference to the trash or history entry. */
export function toStoredEntry(e: {
  id: string
  bytes: number
  isDelete: boolean
  refId: string
}): UndoEntry {
  return e.isDelete || e.bytes > UNDO_INLINE_MAX_BYTES
    ? { id: e.id, bytes: 64, ref: e.refId }
    : { id: e.id, bytes: e.bytes }
}

/**
 * Push, then drop the oldest entries until both the depth and the memory cap
 * hold. The UI says older steps are no longer undoable when anything dropped.
 */
export function pushEntry(stack: UndoStack, entry: UndoEntry): UndoStack {
  const entries = [...stack.entries, entry]
  let dropped = stack.droppedOlder
  let bytes = entries.reduce((n, e) => n + e.bytes, 0)
  while (entries.length > 1 && (entries.length > UNDO_DEPTH || bytes > UNDO_MEMORY_BYTES)) {
    bytes -= entries.shift()!.bytes
    dropped = true
  }
  return { entries, droppedOlder: dropped }
}

export interface ItemChange {
  itemId: string
  /** The item changed elsewhere since the operation. */
  changedSince: boolean
}

export interface BulkOperation {
  opId: string
  items: readonly ItemChange[]
  /** A bulk delete pairs with trash entries. */
  pairsWithTrash: boolean
}

export interface BulkUndo {
  reversed: string[]
  conflicts: string[]
  summary: { reversed: number; total: number }
}

/** Undo reverses the list, or reports which items could not be reversed with counts. */
export function undoBulk(op: BulkOperation): BulkUndo {
  const conflicts = op.items.filter((i) => i.changedSince).map((i) => i.itemId)
  const reversed = op.items.filter((i) => !i.changedSince).map((i) => i.itemId)
  return { reversed, conflicts, summary: { reversed: reversed.length, total: op.items.length } }
}

/** Redo reapplies the same item list, not a re-run of the query. */
export function redoBulk(op: BulkOperation): string[] {
  return op.items.map((i) => i.itemId)
}

/** Bulk operations over 1,000 items are chunked for application and stay one undo entry. */
export function chunkBulk(itemIds: readonly string[]): string[][] {
  const out: string[][] = []
  for (let i = 0; i < itemIds.length; i += BULK_CHUNK) out.push(itemIds.slice(i, i + BULK_CHUNK))
  return out
}

export const DESTRUCTIVE_ACTIONS = [
  'delete',
  'bulk-delete',
  'move-to-trash',
  'remove-from-deck',
  'clear-history',
] as const
export type DestructiveAction = (typeof DESTRUCTIVE_ACTIONS)[number]

export const TOAST_MIN_MS = 8_000
export const TOAST_ENGAGED_MS = 15_000

export function showsUndoToast(action: string): boolean {
  return (DESTRUCTIVE_ACTIONS as readonly string[]).includes(action)
}

/** 8 seconds, 15 while the pointer or focus is inside. */
export function toastDurationMs(engaged: boolean): number {
  return engaged ? TOAST_ENGAGED_MS : TOAST_MIN_MS
}

export type ToastPlacement = { edge: 'inline-end-bottom'; liftForKeyboard: boolean; slide: boolean }

export function toastPlacement(keyboardOpen: boolean, reducedMotion: boolean): ToastPlacement {
  return { edge: 'inline-end-bottom', liftForKeyboard: keyboardOpen, slide: !reducedMotion }
}

/** One toast at a time. A second destructive action replaces the first and says the earlier one is in the trash. */
export function replaceToast(
  current: { actionId: string } | null,
  next: { actionId: string },
): {
  toast: { actionId: string }
  note: 'previous-action-in-trash' | null
} {
  return { toast: next, note: current ? 'previous-action-in-trash' : null }
}

export interface UndoScope {
  focusedPageId: string | null
  stacks: ReadonlyMap<string, number>
  readOnly: boolean
  nativeTextInputFocused: boolean
}

export interface UndoAvailability {
  enabled: boolean
  /** The shortcut falls through to the browser or the native input. */
  fallThrough: boolean
}

/**
 * Undo applies to the focused page only. An empty stack disables the control
 * and never reaches another page. A native text undo is never hijacked, and a
 * read-only view lets the shortcut fall through.
 */
export function undoAvailability(s: UndoScope): UndoAvailability {
  if (s.readOnly || s.nativeTextInputFocused) return { enabled: false, fallThrough: true }
  const n = s.focusedPageId ? (s.stacks.get(s.focusedPageId) ?? 0) : 0
  return { enabled: n > 0, fallThrough: false }
}

export const GLOBAL_UNDO_OFFERED = false

export interface RemoteOverlap {
  localPushedAt: number
  remoteArrivedAt: number | null
  collaboratorsActive: boolean
  alreadyPromptedForOp: boolean
  remoteDeletedBlock: boolean
}

export type OverlapDecision =
  | { prompt: false; reason: 'instant' | 'already-asked' }
  | {
      prompt: true
      choices: ['undo-mine-only', 'keep-everything', 'open-block-history']
      restoreDeletedBlock: boolean
    }

/**
 * A prompt appears only when a remote operation on the same block arrived
 * after the local one was pushed, at most once per operation. A single-user
 * page stays instant.
 */
export function overlapDecision(o: RemoteOverlap): OverlapDecision {
  if (
    o.remoteArrivedAt === null ||
    (!o.collaboratorsActive && o.remoteArrivedAt <= o.localPushedAt)
  ) {
    return { prompt: false, reason: 'instant' }
  }
  if (o.remoteArrivedAt <= o.localPushedAt) return { prompt: false, reason: 'instant' }
  if (o.alreadyPromptedForOp) return { prompt: false, reason: 'already-asked' }
  return {
    prompt: true,
    choices: ['undo-mine-only', 'keep-everything', 'open-block-history'],
    restoreDeletedBlock: o.remoteDeletedBlock,
  }
}
