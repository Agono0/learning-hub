/**
 * Inbox triage (spec 17.02, QCP-003).
 *
 * The inbox lists newest first with a count and a kind filter (rule 1), and the whole flow runs
 * from the keyboard: J and K move, Enter opens, E archives, Delete deletes with an undo toast
 * (rule 2). Moving to a page reuses the clipper's destination picker (rule 3), a task conversion
 * asks for a due date only when wanted (rule 4), archive is reversible for 30 days and delete
 * until the trash is emptied (rule 5), and a batch covers up to 100 items (rule 6).
 *
 * Pure: the list and the key press go in, one action comes out.
 */

export type InboxState = 'new' | 'triaged' | 'archived'

export interface InboxItem {
  id: string
  kind: 'text' | 'link' | 'image' | 'voice' | 'file'
  state: InboxState
  createdAt: number
}

/** QCP-003 rule 5: how long an archive can be undone. */
export const ARCHIVE_REVERSIBLE_DAYS = 30

/** QCP-003 rule 6: the largest batch, so one action cannot rewrite an unbounded list. */
export const BATCH_MAX_ITEMS = 100

/** QCP-003 rule 2: the keyboard map, so the help bar and the handler cannot drift. */
export const TRIAGE_KEYS = {
  next: 'j',
  previous: 'k',
  open: 'enter',
  archive: 'e',
  delete: 'delete',
} as const

export type TriageAction =
  | { kind: 'move'; delta: 1 | -1 }
  | { kind: 'open' }
  | { kind: 'archive'; undo: true }
  | { kind: 'delete'; undo: true }
  | { kind: 'none' }

/** QCP-003 rule 2: one key, one action, and every destructive action carries its undo. */
export function triageAction(key: string): TriageAction {
  const normalized = key.toLowerCase()
  if (normalized === TRIAGE_KEYS.next) return { kind: 'move', delta: 1 }
  if (normalized === TRIAGE_KEYS.previous) return { kind: 'move', delta: -1 }
  if (normalized === TRIAGE_KEYS.open) return { kind: 'open' }
  if (normalized === TRIAGE_KEYS.archive) return { kind: 'archive', undo: true }
  if (normalized === TRIAGE_KEYS.delete) return { kind: 'delete', undo: true }
  return { kind: 'none' }
}

/** QCP-003 rule 1: newest first, with an optional kind filter. */
export function inboxList(
  items: readonly InboxItem[],
  kind: InboxItem['kind'] | null,
): readonly InboxItem[] {
  return items
    .filter((item) => item.state === 'new')
    .filter((item) => kind === null || item.kind === kind)
    .sort((a, b) => b.createdAt - a.createdAt)
}

/** QCP-003 rule 4: a due date is asked for only when the person wants one. */
export function taskConversion(
  item: InboxItem,
  wantsDueDate: boolean,
): {
  from: string
  dueDateAsked: boolean
} {
  return { from: item.id, dueDateAsked: wantsDueDate }
}

/** QCP-003 rules 5 and 6: a batch is bounded, and both batch actions are reversible. */
export function batchAction(ids: readonly string[]): {
  ids: readonly string[]
  refused: number
  undo: true
} {
  return {
    ids: ids.slice(0, BATCH_MAX_ITEMS),
    refused: Math.max(0, ids.length - BATCH_MAX_ITEMS),
    undo: true,
  }
}

/** QCP-003 rule 5: archive is reversible for thirty days and then it is not. */
export function archiveUndoable(archivedAt: number, now: number): boolean {
  return now - archivedAt <= ARCHIVE_REVERSIBLE_DAYS * 24 * 60 * 60 * 1000
}
