/**
 * The tasks page's undo stack (S3-13), kept where the toast can see it.
 *
 * One stack, not two. The failure this file exists to prevent is a toast that says "Undo" while the
 * stack behind Ctrl+Z remembers something else: two undo paths that agree today and drift tomorrow.
 * So the entry the toast shows IS the entry the stack holds, and a delete's entry carries the exact
 * trash snapshot the DELETE response returned, which is also what goes into the trash store.
 *
 * Session-scoped on purpose (the core module says so): reversing an operation on another device is a
 * conflict the sync layer never sees, so this never leaves the browser.
 */
import {
  UNDO_STACK_LIMIT,
  peekUndo,
  popUndo,
  pushUndo,
  type UndoOp,
} from '@learning-hub/core/tasks/undo'
import { trashEntrySchema } from '@learning-hub/core/tasks/trash'
import type { UndoEntry } from '@learning-hub/core/tasks/undo'
import { type TrashEntry } from '@learning-hub/core/tasks'

const KEY = 'lh:task-undo'

/** A stack entry plus the trash snapshot a delete undo needs, when there is one. */
export interface TaskUndoEntry extends UndoEntry {
  trash?: TrashEntry
}

function loadRaw(): TaskUndoEntry[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.sessionStorage.getItem(KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    return parsed
      .map((item) => {
        if (!item || typeof item !== 'object') return null
        const entry = item as TaskUndoEntry
        if (typeof entry.label !== 'string' || typeof entry.at !== 'string') return null
        const op = entry.op as { op?: unknown } | null
        if (!op || typeof op.op !== 'string') return null
        if (entry.trash) {
          const parsedTrash = trashEntrySchema.safeParse(entry.trash)
          if (!parsedTrash.success) return null
          return { ...entry, trash: parsedTrash.data }
        }
        return entry
      })
      .filter((entry): entry is TaskUndoEntry => entry !== null)
      .slice(0, UNDO_STACK_LIMIT)
  } catch {
    return []
  }
}

function persist(entries: TaskUndoEntry[]): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(entries.slice(0, UNDO_STACK_LIMIT)))
  } catch {
    // private mode / quota: the stack stays empty rather than half-written
  }
}

export function listTaskUndo(): TaskUndoEntry[] {
  return loadRaw()
}

/** Pushes one reversible operation and returns the stack as it now stands. */
export function pushTaskUndo(
  entry: { op: UndoOp; label: string; trash?: TrashEntry },
  now: string,
): TaskUndoEntry[] {
  const current = loadRaw()
  const next = pushUndo(current, entry, now) as TaskUndoEntry[]
  const withTrash = next.map((item, index) =>
    index === 0 && entry.trash ? { ...item, trash: entry.trash } : item,
  )
  persist(withTrash)
  return withTrash
}

/** The entry Ctrl+Z (or the toast) would apply, without removing it. */
export function peekTaskUndo(): TaskUndoEntry | null {
  return peekUndo(loadRaw()) as TaskUndoEntry | null
}

/** Removes and returns the top entry. */
export function popTaskUndo(): TaskUndoEntry | null {
  const { stack, popped } = popUndo(loadRaw())
  persist(stack as TaskUndoEntry[])
  return popped as TaskUndoEntry | null
}

/** Drops the whole stack (a full reset has no reason to keep it). */
export function clearTaskUndo(): void {
  persist([])
}
