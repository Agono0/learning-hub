/**
 * Error prevention for destructive actions (BRL-005).
 *
 * A delete is the one place where a calm interface still has to stop someone. The rules this module
 * holds: a delete goes to the trash, so it can be undone; an action that cannot be undone needs a
 * typed confirmation or a hold, not a single tap; a bulk action says how many things it will touch;
 * an undo stays reachable for ten seconds; and a delete that will reach another device warns once.
 *
 * It is a table plus readers over it, so the answer to "what protects this action" is one row rather
 * than something each screen decides. Nothing here renders anything and nothing deletes anything:
 * a caller asks what protection an action needs and then does it.
 *
 * The per-domain undo windows stay with their owners (`NOTE_UNDO_SECONDS` in `../focus/session-notes`,
 * `LEVEL_CHANGE_UNDO_MS` in `../pages/share-levels`, `IMPORT_UNDO_DAYS` in `../capture/import-undo`);
 * this module only states the toast window every surface shares.
 */
import { NOTE_UNDO_SECONDS } from '../focus/session-notes'

/** How an action is protected before it can run. */
export type Protection =
  | 'trash' // goes to the trash and can be restored
  | 'confirm' // one confirmation that names what is lost
  | 'typed' // the reader types a word or a count
  | 'hold' // press and hold, for touch surfaces

export interface DestructiveAction {
  /** Stable id, also the key a screen uses to ask for this row. */
  id: string
  protection: Protection
  /** True when the action can be taken back after it ran. */
  reversible: boolean
  /** True when the delete travels to other devices, which warns once (rule 5). */
  warnsOnSync: boolean
  /** Catalog key for the action's own name, so the table carries no English. */
  labelKey: string
}

/**
 * Every destructive action the app has, with its protection. Adding an action means adding a row
 * here first, which is what keeps rule 6 true: the table is the list.
 */
export const DESTRUCTIVE_ACTIONS: readonly DestructiveAction[] = [
  {
    id: 'page.delete',
    protection: 'trash',
    reversible: true,
    warnsOnSync: true,
    labelKey: 'destructive.page.delete',
  },
  {
    id: 'block.delete',
    protection: 'trash',
    reversible: true,
    warnsOnSync: false,
    labelKey: 'destructive.block.delete',
  },
  {
    id: 'database.row.delete',
    protection: 'trash',
    reversible: true,
    warnsOnSync: true,
    labelKey: 'destructive.row.delete',
  },
  {
    id: 'database.property.delete',
    protection: 'typed',
    reversible: false,
    warnsOnSync: true,
    labelKey: 'destructive.property.delete',
  },
  {
    id: 'deck.delete',
    protection: 'typed',
    reversible: false,
    warnsOnSync: true,
    labelKey: 'destructive.deck.delete',
  },
  {
    id: 'bookmark.group.delete',
    protection: 'confirm',
    reversible: false,
    warnsOnSync: false,
    labelKey: 'destructive.bookmarkGroup.delete',
  },
  {
    id: 'trash.empty',
    protection: 'typed',
    reversible: false,
    warnsOnSync: true,
    labelKey: 'destructive.trash.empty',
  },
  {
    id: 'share.revoke',
    protection: 'confirm',
    reversible: false,
    warnsOnSync: true,
    labelKey: 'destructive.share.revoke',
  },
  {
    id: 'workspace.member.remove',
    protection: 'confirm',
    reversible: false,
    warnsOnSync: true,
    labelKey: 'destructive.member.remove',
  },
  {
    id: 'account.delete',
    protection: 'hold',
    reversible: false,
    warnsOnSync: true,
    labelKey: 'destructive.account.delete',
  },
]

const BY_ID = new Map(DESTRUCTIVE_ACTIONS.map((action) => [action.id, action]))

/** The row for an action, or null when the action is not in the table at all. */
export function destructiveAction(id: string): DestructiveAction | null {
  return BY_ID.get(id) ?? null
}

/**
 * How an action is protected. An unknown action reads as `typed`, the strictest level, so a screen
 * that asks about an action nobody registered still stops and asks the reader to confirm in words.
 */
export function protectionFor(id: string): Protection {
  return destructiveAction(id)?.protection ?? 'typed'
}

/** True when the action needs the reader to type something before it runs. */
export function needsTypedConfirmation(id: string): boolean {
  const protection = protectionFor(id)
  return protection === 'typed' || protection === 'hold'
}

/** True when the action goes to the trash, so a restore path has to exist. */
export function goesToTrash(id: string): boolean {
  return protectionFor(id) === 'trash'
}

/** True when a delete reaches other devices and the screen warns once before it goes. */
export function warnsOnSync(id: string): boolean {
  return destructiveAction(id)?.warnsOnSync ?? true
}

/** True when the action can be taken back after it ran. */
export function isReversible(id: string): boolean {
  return destructiveAction(id)?.reversible ?? false
}

/**
 * The undo toast window every surface shares (rule 4). The note editor's own window is the same
 * number and stays its owner; this constant is for the surfaces that had no window at all.
 */
export const UNDO_TOAST_SECONDS = NOTE_UNDO_SECONDS

/** True when the screen should offer an undo after the action rather than a confirmation before it. */
export function undoOffered(id: string): boolean {
  return isReversible(id)
}

/**
 * True when a bulk action has to say how many things it will touch (rule 3). One item is a plain
 * action; two or more is a count the reader has to see.
 */
export function bulkNeedsCount(count: number): boolean {
  return Number.isFinite(count) && count > 1
}

/**
 * Rule 6 as a check rather than a promise: every row has a protection, a label key, and no two rows
 * share an id. A caller can run this in a test and fail the build if someone adds a row carelessly.
 */
export function auditProtections(): string[] {
  const problems: string[] = []
  const seen = new Set<string>()
  for (const action of DESTRUCTIVE_ACTIONS) {
    if (seen.has(action.id)) problems.push(`${action.id} appears twice`)
    seen.add(action.id)
    if (!action.labelKey.trim()) problems.push(`${action.id} has no label key`)
    if (action.protection === 'trash' && !action.reversible)
      problems.push(`${action.id} goes to the trash but is marked irreversible`)
    if (action.protection !== 'trash' && action.reversible && !action.warnsOnSync)
      problems.push(`${action.id} is reversible without a trash row or a sync warning`)
  }
  return problems
}
