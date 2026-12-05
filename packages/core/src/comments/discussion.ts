/**
 * Page level discussion (spec PGS-312).
 *
 * A page has a flat footer discussion separate from inline threads. It reads
 * oldest first, a reply sits one level deep under the comment it answers, 20
 * comments load at a time, and the header count caps at 99+. A new comment
 * notifies the page owner and the people already in the discussion once each; a
 * muted page notifies only direct mentions. A public reader never sees the
 * discussion, and a full page lock blocks new comments while a partial lock does
 * not. Comments reach an export only when the export dialog asks for them.
 *
 * The capability ids come from the workspace model in
 * `../workspace/capabilities.ts`, so comment rights are never a role string here.
 */
import { validateCommentBody, type CommentRecord } from './anchor'

/** Comments loaded per page of the footer list. */
export const DISCUSSION_PAGE_SIZE = 20

/** The header badge stops counting at this number and shows `99+`. */
export const DISCUSSION_COUNT_CAP = 99

/** Capability that lets a person read and write comments (ADX-002). */
export const COMMENT_CAPABILITY = 'content.comment'

export type PageLock = 'none' | 'partial' | 'full'

export interface DiscussionComment extends CommentRecord {
  /** The top level comment this answers, or null for a top level comment. */
  replyToId: string | null
}

/**
 * Oldest first, each top level comment followed by its replies oldest first.
 * A reply whose parent is gone is shown as a top level comment rather than
 * dropped.
 */
export function orderDiscussion(comments: readonly DiscussionComment[]): DiscussionComment[] {
  const known = new Set(comments.map((comment) => comment.id))
  const roots = comments
    .filter((comment) => comment.replyToId === null || !known.has(comment.replyToId))
    .sort((a, b) => a.createdAt - b.createdAt)
  const out: DiscussionComment[] = []
  for (const root of roots) {
    out.push(root)
    const replies = comments
      .filter((comment) => comment.replyToId === root.id)
      .sort((a, b) => a.createdAt - b.createdAt)
    out.push(...replies)
  }
  return out
}

/** The top level comment a reply should hang from, so the list stays one level deep. */
export function replyParent(
  comments: readonly DiscussionComment[],
  targetId: string,
): string | null {
  const target = comments.find((comment) => comment.id === targetId)
  if (!target) return null
  return target.replyToId ?? target.id
}

export type AddDiscussionResult =
  | { ok: true; comments: DiscussionComment[] }
  | { ok: false; key: 'comments.body.empty' | 'comments.body.limit' | 'comments.reply.missing' }

/** Add a footer comment or a reply to one. A reply to a reply joins the same top level comment. */
export function addDiscussionComment(input: {
  comments: readonly DiscussionComment[]
  pageId: string
  id: string
  authorId: string
  body: string
  at: number
  replyToId?: string | null
}): AddDiscussionResult {
  const checked = validateCommentBody(input.body)
  if (!checked.ok)
    return { ok: false, key: checked.key as 'comments.body.empty' | 'comments.body.limit' }
  let replyToId: string | null = null
  if (input.replyToId) {
    replyToId = replyParent(input.comments, input.replyToId)
    if (replyToId === null) return { ok: false, key: 'comments.reply.missing' }
  }
  const comment: DiscussionComment = {
    id: input.id,
    threadId: input.pageId,
    body: checked.body,
    authorId: input.authorId,
    createdAt: input.at,
    editedAt: null,
    deletedAt: null,
    replyToId,
  }
  return { ok: true, comments: [...input.comments, comment] }
}

export interface DiscussionPage {
  items: DiscussionComment[]
  hasMore: boolean
  nextOffset: number
}

/** One page of the footer list; load more asks for the next 20. */
export function discussionPage(
  comments: readonly DiscussionComment[],
  offset = 0,
  size = DISCUSSION_PAGE_SIZE,
): DiscussionPage {
  const ordered = orderDiscussion(comments)
  const start = Math.max(0, offset)
  const items = ordered.slice(start, start + size)
  const nextOffset = start + items.length
  return { items, hasMore: nextOffset < ordered.length, nextOffset }
}

export interface CountBadge {
  text: string
  /** True when the real count is above the cap and the badge shows `99+`. */
  capped: boolean
  total: number
}

/** The header badge: the count, or `99+` above the cap. */
export function countBadge(total: number): CountBadge {
  const live = Math.max(0, Math.trunc(total))
  if (live > DISCUSSION_COUNT_CAP) {
    return { text: `${DISCUSSION_COUNT_CAP}+`, capped: true, total: live }
  }
  return { text: String(live), capped: false, total: live }
}

export type DiscussionAccessReason = 'public-reader' | 'no-comment-rights' | null

export interface DiscussionAccess {
  visible: boolean
  reason: DiscussionAccessReason
}

/** Anyone with comment rights sees the discussion; a public reader never does. */
export function discussionAccess(input: {
  capabilities: readonly string[]
  isPublicReader: boolean
}): DiscussionAccess {
  if (input.isPublicReader) return { visible: false, reason: 'public-reader' }
  if (!input.capabilities.includes(COMMENT_CAPABILITY)) {
    return { visible: false, reason: 'no-comment-rights' }
  }
  return { visible: true, reason: null }
}

/** A full lock stops new comments; a partial lock and no lock leave commenting on. */
export function canPostToDiscussion(input: {
  capabilities: readonly string[]
  lock: PageLock
}): boolean {
  if (!input.capabilities.includes(COMMENT_CAPABILITY)) return false
  return input.lock !== 'full'
}

export type NotificationReason = 'comment' | 'reply' | 'mention'

export interface DiscussionNotification {
  recipientId: string
  reason: NotificationReason
}

/**
 * Who hears about one footer comment, once each: the page owner and the people
 * already in the discussion. A muted page leaves only the people mentioned. The
 * author never notifies themselves.
 */
export function discussionRecipients(input: {
  comment: DiscussionComment
  pageOwnerId: string
  participantIds: readonly string[]
  mentionedIds: readonly string[]
  muted: boolean
}): DiscussionNotification[] {
  const mentioned = new Set(input.mentionedIds)
  const everyone = new Set<string>([input.pageOwnerId, ...input.participantIds, ...mentioned])
  const candidates = input.muted ? mentioned : everyone
  const out: DiscussionNotification[] = []
  for (const recipientId of candidates) {
    if (recipientId === input.comment.authorId) continue
    const reason: NotificationReason = mentioned.has(recipientId)
      ? 'mention'
      : input.comment.replyToId !== null
        ? 'reply'
        : 'comment'
    out.push({ recipientId, reason })
  }
  return out
}

export interface DiscussionPrefs {
  /** Pages whose discussion is muted for this person. */
  mutedPageIds: readonly string[]
}

export function isDiscussionMuted(prefs: DiscussionPrefs, pageId: string): boolean {
  return prefs.mutedPageIds.includes(pageId)
}

/** Muting keeps the page in the list once, unmuting removes it. */
export function setDiscussionMuted(
  prefs: DiscussionPrefs,
  pageId: string,
  muted: boolean,
): DiscussionPrefs {
  const others = prefs.mutedPageIds.filter((id) => id !== pageId)
  return { mutedPageIds: muted ? [...others, pageId] : others }
}

export interface DiscussionExport {
  comments: DiscussionComment[]
}

/** Comments reach an export only when the export dialog option is on. */
export function discussionExport(
  comments: readonly DiscussionComment[],
  includeComments: boolean,
): DiscussionExport {
  return { comments: includeComments ? orderDiscussion(comments) : [] }
}
