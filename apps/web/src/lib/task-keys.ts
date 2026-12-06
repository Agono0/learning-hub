/**
 * Task list keyboard handling (S3-73, spec 16/115 SCQ-002): one place that
 * turns a keydown into a task-list action through the shortcut map, so the
 * page honors per-device overrides, an unassigned binding and non Latin
 * layouts (letters match by physical key).
 */
import { resolveShortcut } from '@learning-hub/core/tasks/shortcuts'
import { type ShortcutOverrides } from '@learning-hub/core/tasks'

export type TaskKeyAction =
  'cursor-down' | 'cursor-up' | 'select' | 'open' | 'complete' | 'cheat-sheet' | 'cancel'

export interface TaskKeyEvent {
  key: string
  code?: string
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
  metaKey?: boolean
  repeat?: boolean
  isComposing?: boolean
  /** A DOM event target or a plain stand-in; only tagName and isContentEditable are read. */
  target?: EventTarget | { tagName?: string; isContentEditable?: boolean } | null
}

const ACTION_OF: Record<string, TaskKeyAction> = {
  'task.cursor-down': 'cursor-down',
  'task.cursor-up': 'cursor-up',
  'task.select': 'select',
  'task.open': 'open',
  'task.complete': 'complete',
  'app.cheat-sheet': 'cheat-sheet',
  'app.cancel': 'cancel',
}

/** Keys held down repeat only for the cursor; select, open and complete fire once per press. */
const REPEATABLE: ReadonlySet<TaskKeyAction> = new Set(['cursor-down', 'cursor-up'])

/** Typing targets: a shortcut never fires while the learner is typing or picking. */
export function isTypingTarget(target: TaskKeyEvent['target']): boolean {
  const t = target as { tagName?: string; isContentEditable?: boolean } | null | undefined
  const tag = (typeof t?.tagName === 'string' ? t.tagName : '').toUpperCase()
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t?.isContentEditable === true
}

/** The task list action for a keydown, or null when nothing should happen. */
export function taskKeyAction(
  event: TaskKeyEvent,
  overrides: ShortcutOverrides,
  /** `shortcuts.enabled`. Off means the map is off, whatever the chords are. */
  enabled = true,
): TaskKeyAction | null {
  if (!enabled) return null
  if (event.isComposing) return null
  if (event.metaKey) return null // the command key is never part of the grammar
  if (isTypingTarget(event.target)) return null
  const id = resolveShortcut(event, overrides)
  if (id === null) return null
  const action = ACTION_OF[id] ?? null
  if (action === null) return null
  if (event.repeat && !REPEATABLE.has(action)) return null
  return action
}
