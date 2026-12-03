/**
 * @file classes.ts
 * @description Sorting a destructive action into a class, and the pattern each class gets
 * (spec 16.55 CNF-001).
 *
 * "Delete" is not one thing. Removing a tag is undone by tapping undo; deleting a page should sit in
 * the trash for a month; deleting an account cannot be undone at all. When every one of them gets the
 * same dialog, two things go wrong: the reversible action is slowed down by a confirmation nobody
 * needed, and the permanent one is treated as casually as the reversible one.
 *
 * This module is the table and the pattern. It is pure and has no UI: `classFor` answers what kind of
 * action an id is, `patternFor` answers what the interface must show for that kind, and
 * `shortcutMaySkipPattern` is the rule that a keyboard shortcut is a faster way to ask, never a way to
 * skip the confirmation.
 */

/** How far an action can be taken back. */
export type ActionClass = 'reversible' | 'recoverable' | 'permanent'

/** What the interface must show for a class. */
export type ActionPattern = 'undo_toast' | 'trash' | 'typed_confirm' | 'two_step_confirm'

/**
 * The actions the app performs that lose something, and their class.
 *
 * A missing id is treated as permanent by `classFor`: the safe answer when nobody has classified an
 * action is the one that asks the most of the reader, not the one that assumes it can be undone.
 */
export const ACTION_CLASSES: Readonly<Record<string, ActionClass>> = {
  'tag.remove': 'reversible',
  'card.reset': 'reversible',
  'page.archive': 'reversible',
  'note.delete': 'recoverable',
  'page.delete': 'recoverable',
  'folder.delete': 'recoverable',
  'import.replace': 'permanent',
  'workspace.delete': 'permanent',
  'account.delete': 'permanent',
}

/** The class of an action; an action nobody classified counts as permanent (rule 1 to 3). */
export function classFor(actionId: string): ActionClass {
  return ACTION_CLASSES[actionId] ?? 'permanent'
}

/**
 * The pattern a class gets (rules 1 to 3): a reversible action shows an undo, a recoverable one goes
 * to the trash, and a permanent one needs a confirmation the reader cannot click through by reflex.
 */
export function patternFor(cls: ActionClass): ActionPattern {
  switch (cls) {
    case 'reversible':
      return 'undo_toast'
    case 'recoverable':
      return 'trash'
    case 'permanent':
      return 'typed_confirm'
  }
}

/** The pattern for an action id, which is what a call site actually has. */
export function patternForAction(actionId: string): ActionPattern {
  return patternFor(classFor(actionId))
}

/** True when the action needs a confirmation step before it runs. */
export function needsConfirmation(actionId: string): boolean {
  return patternForAction(actionId) !== 'undo_toast'
}

/** True when the action can be taken back by an undo, which is what makes a confirmation unnecessary. */
export function hasUndo(actionId: string): boolean {
  return patternForAction(actionId) === 'undo_toast'
}

/**
 * True when the confirmation must be typed rather than clicked, which is reserved for the actions
 * that cannot be undone at all.
 */
export function needsTypedConfirmation(actionId: string): boolean {
  return patternForAction(actionId) === 'typed_confirm'
}

/**
 * Whether a keyboard shortcut may skip the pattern (rule 5). Never: a shortcut is a faster way to ask
 * for the same action, and a reader who deletes a page with a key has the same page to lose.
 */
export function shortcutMaySkipPattern(_actionId: string): boolean {
  return false
}
