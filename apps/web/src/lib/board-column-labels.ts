/**
 * The names of a board's built-in columns (#8409).
 *
 * A column carries a `label` string because a custom view's column is named by the person who
 * built it, and that label must render exactly as typed. The built-in views are different: their
 * columns come from `kanbanBoardView()` and `eisenhowerBoardView()` in core, which set an English
 * label for the API and a stable id for the rule chip. Those ids are what this map covers, so a
 * built-in column reads from the catalog and a custom column keeps its own words.
 *
 * Three id spaces reach here, which is why the map lists each one rather than one shape:
 *
 * - the column id (`kanban-none`, `eisenhower-q1`) - what the built-in views build;
 * - the chip id (`builtin:kanban:none`, `builtin:eisenhower:q1`) - what the header reads first,
 *   because a saved custom view stores a preset chip beside its column (#5198);
 * - the preset chip id (`preset:high`) - what the page's own chip list builds.
 *
 * Before this file the map lived in the page and covered the first and third only, so every
 * built-in column fell through to its English label while its rule sentence underneath was Arabic.
 */
export const COLUMN_LABEL_KEYS: Record<string, string> = {
  'kanban-none': 'boards.column.none',
  'kanban-low': 'boards.column.low',
  'kanban-medium': 'boards.column.medium',
  'kanban-high': 'boards.column.high',
  'kanban-done': 'boards.column.done',
  'eisenhower-q1': 'boards.column.q1',
  'eisenhower-q2': 'boards.column.q2',
  'eisenhower-q3': 'boards.column.q3',
  'eisenhower-q4': 'boards.column.q4',
  'builtin:kanban:none': 'boards.column.none',
  'builtin:kanban:low': 'boards.column.low',
  'builtin:kanban:medium': 'boards.column.medium',
  'builtin:kanban:high': 'boards.column.high',
  'builtin:kanban:done': 'boards.column.done',
  'builtin:eisenhower:q1': 'boards.column.q1',
  'builtin:eisenhower:q2': 'boards.column.q2',
  'builtin:eisenhower:q3': 'boards.column.q3',
  'builtin:eisenhower:q4': 'boards.column.q4',
  // A saved custom view stores the preset chip beside each column, so the column can be named
  // from the catalog at read time instead of showing the English label it was built with (#5198).
  'preset:high': 'boards.column.high',
  'preset:medium': 'boards.column.medium',
  'preset:overdue': 'boards.column.overdue',
  'preset:week': 'boards.column.dueSoon',
  'preset:someday': 'boards.column.someday',
  'preset:done': 'boards.column.done',
}

/** The catalog key for a built-in column id, or null when the id belongs to a custom view. */
export function builtinColumnKey(id: string): string | null {
  return COLUMN_LABEL_KEYS[id] ?? null
}

/** A built-in column's name from the catalog; a custom view's own label is used as it is. */
export function columnLabel(t: (key: string) => string, id: string, fallback: string): string {
  const key = builtinColumnKey(id)
  return key === null ? fallback : t(key)
}
