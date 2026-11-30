/**
 * Inline comment anchors and threads (spec PGS-310).
 *
 * A thread anchors to a text range stored as block id plus start and end
 * offsets plus the quoted text, capped at 200 characters. Offsets are code
 * point offsets, so Arabic text with embedded Latin keeps its anchor, and a
 * quote is stored as written for repair after edits.
 */

/** Longest quote a thread stores. */
export const MAX_QUOTE_CHARS = 200

/** A thread holds at most this many comments. */
export const MAX_THREAD_COMMENTS = 200

/** Longest comment body. */
export const MAX_COMMENT_CHARS = 4000

export interface Anchor {
  blockId: string
  /** Code point offset into the block text. */
  startOffset: number
  /** Code point offset, exclusive. */
  endOffset: number
  /** Text as written at anchor time, at most 200 characters. */
  quote: string
}

/** Text between two code point offsets. */
export function sliceCodePoints(text: string, start: number, end: number): string {
  return [...text].slice(start, end).join('')
}

/** Code point length, so an emoji or an Arabic letter counts once. */
export function codePointLength(text: string): number {
  return [...text].length
}

export type AnchorResult = { ok: true; anchor: Anchor } | { ok: false; key: string }

/** Build an anchor from a selection, refusing an empty or backwards range. */
export function createAnchor(input: {
  blockId: string
  text: string
  start: number
  end: number
}): AnchorResult {
  const length = codePointLength(input.text)
  const start = Math.max(0, Math.min(input.start, length))
  const end = Math.max(0, Math.min(input.end, length))
  if (end <= start) return { ok: false, key: 'comments.anchor.empty' }
  const quote = sliceCodePoints(input.text, start, end).slice(0, MAX_QUOTE_CHARS)
  return { ok: true, anchor: { blockId: input.blockId, startOffset: start, endOffset: end, quote } }
}

/** True when an offset falls inside the anchored range. */
export function anchorCovers(anchor: Anchor, offset: number): boolean {
  return offset >= anchor.startOffset && offset < anchor.endOffset
}

/** Two ranges overlap when each starts before the other ends. */
export function anchorsOverlap(a: Anchor, b: Anchor): boolean {
  return a.blockId === b.blockId && a.startOffset < b.endOffset && b.startOffset < a.endOffset
}

export interface Thread {
  id: string
  pageId: string
  anchor: Anchor | null
  createdAt: number
  resolvedAt: number | null
  resolvedBy: string | null
  orphanedAt: number | null
  comments: readonly CommentRecord[]
}

/** Threads in paint order: oldest first, so the newest overlapping thread is on top. */
export function layerThreads(threads: readonly Thread[]): Thread[] {
  return [...threads].sort((a, b) => a.createdAt - b.createdAt)
}

/** Marker colour index for a thread, stable per thread id. */
export function markerColor(threadId: string): number {
  let hash = 0
  for (const char of threadId) hash = (hash * 31 + char.codePointAt(0)!) % 8
  return hash
}

export interface CommentRecord {
  id: string
  threadId: string
  body: string
  authorId: string
  createdAt: number
  editedAt: number | null
  deletedAt: number | null
}

export type AddCommentCheck =
  { allowed: true } | { allowed: false; key: string; params: { limit: number } }

/** The 201st comment is refused with the limit stated. */
export function canAddComment(thread: Thread): AddCommentCheck {
  const live = thread.comments.filter((comment) => comment.deletedAt === null).length
  if (live >= MAX_THREAD_COMMENTS) {
    return { allowed: false, key: 'comments.thread.limit', params: { limit: MAX_THREAD_COMMENTS } }
  }
  return { allowed: true }
}

export type BodyCheck =
  { ok: true; body: string } | { ok: false; key: string; params: { limit: number } }

/** Comment bodies are plain text with mentions and links, up to 4000 characters. */
export function validateCommentBody(body: string): BodyCheck {
  const trimmed = body.trim()
  if (!trimmed)
    return { ok: false, key: 'comments.body.empty', params: { limit: MAX_COMMENT_CHARS } }
  if (codePointLength(trimmed) > MAX_COMMENT_CHARS) {
    return { ok: false, key: 'comments.body.limit', params: { limit: MAX_COMMENT_CHARS } }
  }
  return { ok: true, body: trimmed }
}

/** Only the author edits a comment. */
export function canEditComment(comment: CommentRecord, actorId: string): boolean {
  return comment.deletedAt === null && comment.authorId === actorId
}

/** An editor with manage rights deletes any comment; an author deletes their own. */
export function canDeleteComment(
  comment: CommentRecord,
  actor: { id: string; canManage: boolean },
): boolean {
  if (comment.deletedAt !== null) return false
  return actor.canManage || comment.authorId === actor.id
}

export interface CommentView {
  authorId: string
  createdAt: number
  edited: boolean
  editedAt: number | null
  deleted: boolean
  /** Text key shown instead of a body for a deleted comment. */
  stubKey: string | null
}

/** What a comment shows: author, time, and the edited mark with its time. */
export function commentView(comment: CommentRecord): CommentView {
  return {
    authorId: comment.authorId,
    createdAt: comment.createdAt,
    edited: comment.editedAt !== null,
    editedAt: comment.editedAt,
    deleted: comment.deletedAt !== null,
    stubKey: comment.deletedAt !== null ? 'comments.deleted-stub' : null,
  }
}

export interface EditResult {
  comment: CommentRecord
  view: CommentView
}

/** An edit records the author and the edit time and leaves the original time alone. */
export function editComment(input: {
  comment: CommentRecord
  actorId: string
  body: string
  at: number
}): EditResult | { error: 'not-author' | 'invalid-body' } {
  if (!canEditComment(input.comment, input.actorId)) return { error: 'not-author' }
  const checked = validateCommentBody(input.body)
  if (!checked.ok) return { error: 'invalid-body' }
  const comment = { ...input.comment, body: checked.body, editedAt: input.at }
  return { comment, view: commentView(comment) }
}

/**
 * A deleted comment leaves a stub so the thread keeps its shape. Deleting the
 * only comment removes the thread.
 */
export function deleteComment(input: {
  thread: Thread
  commentId: string
  actor: { id: string; canManage: boolean }
  at: number
}): { thread: Thread | null } {
  const target = input.thread.comments.find((comment) => comment.id === input.commentId)
  if (!target || !canDeleteComment(target, input.actor)) return { thread: input.thread }
  const comments = input.thread.comments.map((comment) =>
    comment.id === input.commentId ? { ...comment, body: '', deletedAt: input.at } : comment,
  )
  const remaining = comments.filter((comment) => comment.deletedAt === null)
  if (remaining.length === 0) return { thread: null }
  return { thread: { ...input.thread, comments } }
}

/** Opening a thread scrolls the anchor into view and focuses the reply field. */
export function openThread(thread: Thread): {
  scrollTo: { blockId: string; startOffset: number; endOffset: number } | null
  focus: 'reply-field'
} {
  return {
    scrollTo: thread.anchor
      ? {
          blockId: thread.anchor.blockId,
          startOffset: thread.anchor.startOffset,
          endOffset: thread.anchor.endOffset,
        }
      : null,
    focus: 'reply-field',
  }
}
