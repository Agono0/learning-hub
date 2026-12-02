/**
 * Comment moderation (spec 09 COL-026): the edit window, the capped edit
 * history, hiding with a reason, reporting, and what a hidden or deleted
 * comment can no longer do.
 *
 * Rules this module owns:
 *  - an author edits within 24 hours of writing; the action is hidden after
 *    that, and the history keeps at most five previous bodies for moderators
 *    and is never shown to readers;
 *  - hiding requires a reason from the fixed list, is reversible, and keeps the
 *    comment for moderators with a "hidden" label;
 *  - a hidden or deleted comment cannot be quoted or mentioned again, and an
 *    existing quote shows the stub;
 *  - reporting notifies page admins only and never the author.
 */

/** The edit window, measured from the comment's creation. One definition, in anchor-remap. */
import { COMMENT_EDIT_WINDOW_MS } from './anchor-remap'
export { COMMENT_EDIT_WINDOW_MS }

/** Previous bodies kept per comment for moderators. */
export const MAX_PREVIOUS_VERSIONS = 5

/** Why a moderator hid a comment. */
export const HIDE_REASONS = ['spam', 'abuse', 'off-topic', 'personal-data'] as const
export type HideReason = (typeof HIDE_REASONS)[number]

/** Why a reader reported a comment. */
export const REPORT_REASONS = [...HIDE_REASONS, 'other'] as const
export type ReportReason = (typeof REPORT_REASONS)[number]

/** The comment as the rules need it. */
export interface ModerateComment {
  id: string
  authorId: string
  createdAt: number
  editedAt: number | null
  deletedAt: number | null
  hiddenAt: number | null
}

export type ModerationRefusal =
  | 'comments.edit.forbidden'
  | 'comments.edit.window-closed'
  | 'comments.hide.reason'
  | 'comments.hide.forbidden'
  | 'comments.report.forbidden'
  | 'comments.report.reason'
  | 'comments.report.self'

export type Decision = { ok: true } | { ok: false; key: ModerationRefusal }

/** The author edits their own live comment inside the window. */
export function checkCommentEdit(input: {
  comment: ModerateComment
  actorId: string
  now: number
}): Decision {
  if (input.comment.authorId !== input.actorId) return { ok: false, key: 'comments.edit.forbidden' }
  if (input.comment.deletedAt !== null || input.comment.hiddenAt !== null) {
    return { ok: false, key: 'comments.edit.forbidden' }
  }
  if (input.now - input.comment.createdAt >= COMMENT_EDIT_WINDOW_MS) {
    return { ok: false, key: 'comments.edit.window-closed' }
  }
  return { ok: true }
}

/** True while the edit action should be offered. */
export function editWindowOpen(comment: ModerateComment, now: number): boolean {
  return (
    comment.deletedAt === null &&
    comment.hiddenAt === null &&
    now - comment.createdAt < COMMENT_EDIT_WINDOW_MS
  )
}

export interface PreviousVersion {
  body: string
  editedAt: number
}

/** Push the old body onto the history, keeping the newest five. */
export function appendPreviousVersion(
  history: readonly PreviousVersion[],
  body: string,
  at: number,
): PreviousVersion[] {
  return [...history, { body, editedAt: at }].slice(-MAX_PREVIOUS_VERSIONS)
}

/** Hiding needs write access and one of the fixed reasons. */
export function canHideComment(input: {
  comment: ModerateComment
  canWrite: boolean
  reason: string
}): Decision {
  if (!input.canWrite) return { ok: false, key: 'comments.hide.forbidden' }
  if (!(HIDE_REASONS as readonly string[]).includes(input.reason)) {
    return { ok: false, key: 'comments.hide.reason' }
  }
  if (input.comment.deletedAt !== null) return { ok: false, key: 'comments.hide.forbidden' }
  return { ok: true }
}

/** Reporting is for other people's live comments, with a reason from the list. */
export function canReportComment(input: {
  comment: ModerateComment
  reporterId: string
  reason: string
}): Decision {
  if (input.comment.authorId === input.reporterId) return { ok: false, key: 'comments.report.self' }
  if (input.comment.deletedAt !== null || input.comment.hiddenAt !== null) {
    return { ok: false, key: 'comments.report.forbidden' }
  }
  if (!(REPORT_REASONS as readonly string[]).includes(input.reason)) {
    return { ok: false, key: 'comments.report.reason' }
  }
  return { ok: true }
}

/** A hidden or deleted comment cannot be quoted or mentioned again. */
export function commentQuoteable(comment: ModerateComment): boolean {
  return comment.deletedAt === null && comment.hiddenAt === null
}

/** What a reader sees in place of the body. */
export type CommentStub = 'none' | 'deleted' | 'hidden'

export function commentStub(comment: ModerateComment): CommentStub {
  if (comment.deletedAt !== null) return 'deleted'
  if (comment.hiddenAt !== null) return 'hidden'
  return 'none'
}
