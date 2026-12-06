/**
 * One history entry per saved settings change (DSG-607).
 *
 * A save covers every field changed in that panel session, so undo takes back the whole save, not
 * one field at a time. The entry keeps the config before and after, so undo restores the earlier
 * one exactly, including fields that had been reset to defaults, and redo puts the later one back.
 * A later edit clears the redo branch, the stack keeps the same fifty entries as other edits, and
 * the label and the announcement name the widget and how many fields moved. Undo never refetches a
 * binding whose value did not change.
 */
export interface ConfigEntry {
  kind: 'config'
  widgetId: string
  widgetTitle: string
  /** The fields this save moved, in schema order. */
  fields: string[]
  before: Record<string, unknown>
  after: Record<string, unknown>
  /** Binding fields whose value changed, so only those refetch. */
  bindings: string[]
}

export const HISTORY_LIMIT = 50

export interface HistoryStack {
  entries: ConfigEntry[]
  /** Entries taken off the top by undo, newest first. */
  redo: ConfigEntry[]
}

export function emptyHistory(): HistoryStack {
  return { entries: [], redo: [] }
}

function changedFields(before: Record<string, unknown>, after: Record<string, unknown>): string[] {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)])
  return [...keys].filter((key) => before[key] !== after[key])
}

/**
 * Rule 1: a save becomes one entry, or none when nothing moved. `bindingKeys` names the fields that
 * would fetch remote data (rule 7).
 */
export function makeConfigEntry(input: {
  widgetId: string
  widgetTitle: string
  before: Record<string, unknown>
  after: Record<string, unknown>
  bindingKeys?: readonly string[]
}): ConfigEntry | null {
  const fields = changedFields(input.before, input.after)
  if (fields.length === 0) return null
  const bindingKeys = input.bindingKeys ?? []
  return {
    kind: 'config',
    widgetId: input.widgetId,
    widgetTitle: input.widgetTitle,
    fields,
    before: { ...input.before },
    after: { ...input.after },
    bindings: fields.filter((key) => bindingKeys.includes(key)),
  }
}

/** Rule 1 and rule 5: a new entry clears the redo branch and the stack stays at fifty. */
export function pushEntry(stack: HistoryStack, entry: ConfigEntry): HistoryStack {
  const entries = [...stack.entries, entry].slice(-HISTORY_LIMIT)
  return { entries, redo: [] }
}

export interface UndoResult {
  stack: HistoryStack
  /** The config to show, or null when there was nothing to take back. */
  config: Record<string, unknown> | null
  entry: ConfigEntry | null
}

/** Rule 2: undo puts the earlier config back exactly. */
export function undoEntry(stack: HistoryStack): UndoResult {
  const entry = stack.entries[stack.entries.length - 1]
  if (!entry) return { stack, config: null, entry: null }
  return {
    stack: { entries: stack.entries.slice(0, -1), redo: [entry, ...stack.redo] },
    config: { ...entry.before },
    entry,
  }
}

/** Rule 5: redo restores the later config. */
export function redoEntry(stack: HistoryStack): UndoResult {
  const entry = stack.redo[0]
  if (!entry) return { stack, config: null, entry: null }
  return {
    stack: { entries: [...stack.entries, entry], redo: stack.redo.slice(1) },
    config: { ...entry.after },
    entry,
  }
}

/** Rule 3: the history row names the widget and the number of fields. */
export function entryLabel(entry: ConfigEntry): {
  key: string
  params: Record<string, string | number>
} {
  return {
    key: 'designer.history.config',
    params: { widget: entry.widgetTitle, count: entry.fields.length },
  }
}

/** Rule 6: the announcement says what was undone, politely. */
export function undoAnnouncement(entry: ConfigEntry): {
  key: string
  params: Record<string, string | number>
} {
  return {
    key: 'designer.history.undid',
    params: { widget: entry.widgetTitle, count: entry.fields.length },
  }
}

/** Rule 7: only a binding whose value changed may refetch on undo or redo. */
export function refetchOnUndo(entry: ConfigEntry): string[] {
  return [...entry.bindings]
}
