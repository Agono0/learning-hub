/**
 * Sticky moderation and young mode (COL-1015). Young members add stickies only on pages a teacher turned on.
 */
import { filterContentSafety } from '../online'

export type StickyPolicyRefusal = 'sticky_blocked' | 'young_off_for_page' | 'not_editor'

export function youngMemberMayAdd(input: { memberIsYoung: boolean; pageYoungStickiesOn: boolean }): boolean {
  return !input.memberIsYoung || input.pageYoungStickiesOn
}

/**
 * A sticky passes the content safety filter before it is saved. A blocked sticky is not stored;
 * the caller shows a plain refusal.
 */
export function checkStickyText(
  text: string,
): { ok: true; text: string } | { ok: false; reason: 'sticky_blocked' } {
  const result = filterContentSafety(text)
  if (!result.isClean) return { ok: false, reason: 'sticky_blocked' }
  return { ok: true, text: result.clean }
}

/** A teacher can delete any sticky; an author can delete their own. */
export function canDeleteSticky(input: { actorId: string; actorRole: string; authorId: string }): boolean {
  if (input.actorRole === 'teacher' || input.actorRole === 'owner') return true
  return input.actorId === input.authorId
}

export interface DeleteLogEntry {
  stickyId: string
  actorId: string
  action: 'sticky.deleted'
}

/** Each delete is logged in page history. */
export function deleteSticky(input: {
  stickyId: string
  actorId: string
  actorRole: string
  authorId: string
}): { ok: true; log: DeleteLogEntry } | { ok: false; reason: 'not_editor' } {
  if (!canDeleteSticky(input)) return { ok: false, reason: 'not_editor' }
  return { ok: true, log: { stickyId: input.stickyId, actorId: input.actorId, action: 'sticky.deleted' } }
}
