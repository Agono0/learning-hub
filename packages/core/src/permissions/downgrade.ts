/**
 * What to do when the answer from `GET /api/me/access` changes (spec 11 PRM-102 rules 3 and 5).
 *
 * The cache makes a role change reach the browser within a minute. This decides what the browser
 * then says and does, and it is a pure function on purpose: the client has one job at that moment,
 * and it must not be possible for a refresh to be handled one way on a focus event and another way
 * on an invalidation event.
 *
 * - a narrower level is a downgrade: the notice names the new role, an open editor goes read-only,
 *   and a save attempted from it is refused rather than written and then rejected by the server;
 * - the draft is never dropped here. This module answers what the editor should do, and the editor
 *   owns its text, so "read-only" means the save is refused, not that the text is cleared;
 * - a wider level is an upgrade and says nothing: nobody needs a toast for getting more access;
 * - losing the workspace entirely is its own answer, because the client cannot name a role for
 *   someone who no longer has one.
 *
 * Nothing here decides access. It reads the difference between two answers the server gave.
 */
import { levelRank, type ShareLevel } from '../pages/share-levels'

export interface AccessSnapshot {
  /** The role the server answered with: a built-in name or a custom role id. */
  role: string
  /** The level that role gives on the page (or in the workspace, for the workspace scope). */
  level: ShareLevel
}

export type AccessChangeKind = 'none' | 'downgrade' | 'upgrade' | 'removed'

export interface AccessChange {
  kind: AccessChangeKind
  /** The level in force after the change, or null when access is gone. */
  level: ShareLevel | null
  /** Rule 5: an open editor must stop accepting saves. */
  readOnly: boolean
  /** Rule 5: a save from the open editor is refused, with `noticeKey` naming the new role. */
  blockSave: boolean
  /** The key of the sentence to show, or null when the change is not worth a word. */
  noticeKey: string | null
  /** The role the sentence names, for the `{role}` parameter. Null when there is none. */
  role: string | null
}

/** PRM-102 UI: "Your role changed to {role}". */
export const DOWNGRADE_NOTICE_KEY = 'l11.access.downgrade'
/** PRM-102 rule 5: the save refusal, which also names the new role. */
export const SAVE_BLOCKED_KEY = 'l11.access.save-blocked'
/** A principal who is no longer in the workspace at all. */
export const REMOVED_NOTICE_KEY = 'l11.access.removed'

const NOTHING: AccessChange = {
  kind: 'none',
  level: null,
  readOnly: false,
  blockSave: false,
  noticeKey: null,
  role: null,
}

/**
 * Compare two server answers. `before` is null on the first read of a session: the first answer is
 * not a change, so it says nothing and blocks nothing.
 */
export function decideAccessChange(input: {
  before: AccessSnapshot | null
  after: AccessSnapshot | null
  /** Whether an editor is open with unsaved text, which is what rule 5 is about. */
  editing: boolean
}): AccessChange {
  const { before, after, editing } = input

  if (!after) {
    // Removed, or refused on the next request (rule 4). There is no role left to name.
    return {
      kind: 'removed',
      level: null,
      readOnly: true,
      blockSave: editing,
      noticeKey: REMOVED_NOTICE_KEY,
      role: null,
    }
  }

  if (!before) return { ...NOTHING, level: after.level }

  const was = levelRank(before.level)
  const now = levelRank(after.level)
  if (now < was) {
    return {
      kind: 'downgrade',
      level: after.level,
      readOnly: true,
      blockSave: editing,
      noticeKey: DOWNGRADE_NOTICE_KEY,
      role: after.role,
    }
  }
  if (now > was) return { ...NOTHING, kind: 'upgrade', level: after.level }
  // Same level under another name (a custom role renamed, say) is not a change of access.
  return { ...NOTHING, level: after.level }
}

/**
 * The sentence a refused save shows. Separate from the notice because it is read by someone who is
 * looking at their own unsaved text and needs to know why it did not save, not just that something
 * changed.
 */
export function saveBlockedNotice(
  change: AccessChange,
): { key: string; role: string | null } | null {
  if (!change.blockSave) return null
  return {
    key: change.kind === 'removed' ? REMOVED_NOTICE_KEY : SAVE_BLOCKED_KEY,
    role: change.role,
  }
}
