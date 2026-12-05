/**
 * Comment moderation and reactions storage (spec 09 COL-026, COL-027). The
 * rules — the 24-hour edit window, the five-version cap, the hide reason list,
 * the toggle and the aggregation — live in `@learning-hub/core/comments`; this
 * file stores what they decide and returns their refusals unchanged.
 */
import { and, eq, inArray, isNull } from 'drizzle-orm'
import {
  appendPreviousVersion,
  checkCommentEdit,
  canHideComment,
  canReportComment,
  toggleReaction,
  type ModerationRefusal,
  type PreviousVersion,
  type ReactionToggle,
} from '@learning-hub/core/comments/index'
import { getDb, type LearningHubDB } from '../client'
import { commentComments, commentReactions, commentReports, commentThreads } from '../schema'

export interface ModerateCommentRow {
  id: string
  threadId: string
  body: string
  authorId: string
  createdAt: number
  editedAt: number | null
  deletedAt: number | null
  hiddenAt: number | null
  hiddenBy: string | null
  hideReason: string | null
  previousVersions: PreviousVersion[]
}

function toRow(row: typeof commentComments.$inferSelect): ModerateCommentRow {
  let previousVersions: PreviousVersion[] = []
  if (row.previousVersionsJson) {
    try {
      const parsed = JSON.parse(row.previousVersionsJson) as PreviousVersion[]
      if (Array.isArray(parsed)) previousVersions = parsed
    } catch {
      previousVersions = []
    }
  }
  return {
    id: row.id,
    threadId: row.threadId,
    body: row.body,
    authorId: row.authorId,
    createdAt: row.createdAt,
    editedAt: row.editedAt,
    deletedAt: row.deletedAt,
    hiddenAt: row.hiddenAt,
    hiddenBy: row.hiddenBy,
    hideReason: row.hideReason,
    previousVersions,
  }
}

/** One comment as the moderation rules need it, or null when it does not exist. */
export function getModerateComment(
  id: string,
  opts: { db?: LearningHubDB } = {},
): ModerateCommentRow | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(commentComments).where(eq(commentComments.id, id)).get()
  return row ? toRow(row) : null
}

/** The workspace a comment lives in, for scoping its routes; null when it does not exist. */
/** The page a comment hangs on, through its thread. Used to attribute a deletion in the page audit. */
export function getCommentPage(
  commentId: string,
  opts: { db?: LearningHubDB } = {},
): string | null {
  const db = opts.db ?? getDb()
  const row = db
    .select({ pageId: commentThreads.pageId })
    .from(commentComments)
    .innerJoin(commentThreads, eq(commentThreads.id, commentComments.threadId))
    .where(eq(commentComments.id, commentId))
    .get()
  return row?.pageId ?? null
}

export function getCommentWorkspace(
  commentId: string,
  opts: { db?: LearningHubDB } = {},
): string | null {
  const db = opts.db ?? getDb()
  const row = db
    .select({ workspaceId: commentThreads.workspaceId })
    .from(commentComments)
    .innerJoin(commentThreads, eq(commentThreads.id, commentComments.threadId))
    .where(eq(commentComments.id, commentId))
    .get()
  return row?.workspaceId ?? null
}

export type EditOutcome =
  { ok: true; comment: ModerateCommentRow } | { ok: false; key: ModerationRefusal }

/** Edit inside the window, keeping the old body in the capped history. */
export function editCommentBody(
  input: { id: string; actorId: string; body: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): EditOutcome {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const comment = getModerateComment(input.id, { db })
  if (!comment) return { ok: false, key: 'comments.edit.forbidden' }
  const decision = checkCommentEdit({ comment, actorId: input.actorId, now })
  if (!decision.ok) return { ok: false, key: decision.key }
  const body = input.body.trim()
  if (body.length === 0) return { ok: false, key: 'comments.edit.forbidden' }
  const history = appendPreviousVersion(comment.previousVersions, comment.body, now)
  db.update(commentComments)
    .set({ body, editedAt: now, previousVersionsJson: JSON.stringify(history) })
    .where(and(eq(commentComments.id, input.id), isNull(commentComments.deletedAt)))
    .run()
  return { ok: true, comment: getModerateComment(input.id, { db })! }
}

export type HideOutcome = { ok: true } | { ok: false; key: ModerationRefusal }

/** Hide with a reason; hiding twice with a new reason replaces it. */
export function hideComment(
  input: { id: string; hiddenBy: string; reason: string; canWrite: boolean },
  opts: { db?: LearningHubDB; now?: number } = {},
): HideOutcome {
  const db = opts.db ?? getDb()
  const comment = getModerateComment(input.id, { db })
  if (!comment) return { ok: false, key: 'comments.hide.forbidden' }
  const decision = canHideComment({ comment, canWrite: input.canWrite, reason: input.reason })
  if (!decision.ok) return { ok: false, key: decision.key }
  db.update(commentComments)
    .set({ hiddenAt: opts.now ?? Date.now(), hiddenBy: input.hiddenBy, hideReason: input.reason })
    .where(eq(commentComments.id, input.id))
    .run()
  return { ok: true }
}

/** Hiding is reversible; the reason is cleared with it. */
export function unhideComment(id: string, opts: { db?: LearningHubDB } = {}): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .update(commentComments)
      .set({ hiddenAt: null, hiddenBy: null, hideReason: null })
      .where(eq(commentComments.id, id))
      .run().changes > 0
  )
}

export type ReportOutcome = { ok: true; reportId: string } | { ok: false; key: ModerationRefusal }

/** Report a comment; page admins hear about it and the author does not. */
export function reportComment(
  input: { id: string; reportId: string; reporterId: string; reason: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): ReportOutcome {
  const db = opts.db ?? getDb()
  const comment = getModerateComment(input.id, { db })
  if (!comment) return { ok: false, key: 'comments.report.forbidden' }
  const decision = canReportComment({
    comment,
    reporterId: input.reporterId,
    reason: input.reason,
  })
  if (!decision.ok) return { ok: false, key: decision.key }
  db.insert(commentReports)
    .values({
      id: input.reportId,
      commentId: input.id,
      reporterId: input.reporterId,
      reason: input.reason,
      createdAt: opts.now ?? Date.now(),
    })
    .run()
  return { ok: true, reportId: input.reportId }
}

/** Every report on one comment, oldest first. */
export function listCommentReports(
  commentId: string,
  opts: { db?: LearningHubDB } = {},
): Array<{ id: string; reporterId: string; reason: string; createdAt: number }> {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(commentReports)
    .where(eq(commentReports.commentId, commentId))
    .all()
    .map((row) => ({
      id: row.id,
      reporterId: row.reporterId,
      reason: row.reason,
      createdAt: row.createdAt,
    }))
}

/** Toggle one reaction, storing the add or the removal the rules chose. */
export function reactToComment(
  input: {
    commentId: string
    userId: string
    emoji: string
    custom?: readonly string[]
    canReact: boolean
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): ReactionToggle {
  const db = opts.db ?? getDb()
  const comment = getModerateComment(input.commentId, { db })
  if (!comment || comment.deletedAt !== null || comment.hiddenAt !== null) {
    return { ok: false, key: 'comments.reaction.forbidden' }
  }
  const existing = db
    .select()
    .from(commentReactions)
    .where(eq(commentReactions.commentId, input.commentId))
    .all()
  const toggle = toggleReaction({
    existing,
    commentId: input.commentId,
    userId: input.userId,
    emoji: input.emoji,
    custom: input.custom,
    canReact: input.canReact,
  })
  if (!toggle.ok) return toggle
  if (toggle.action === 'added') {
    db.insert(commentReactions)
      .values({
        commentId: input.commentId,
        userId: input.userId,
        emoji: input.emoji,
        createdAt: opts.now ?? Date.now(),
      })
      .onConflictDoNothing()
      .run()
  } else {
    db.delete(commentReactions)
      .where(
        and(
          eq(commentReactions.commentId, input.commentId),
          eq(commentReactions.userId, input.userId),
          eq(commentReactions.emoji, input.emoji),
        ),
      )
      .run()
  }
  return toggle
}

/** Every reaction on the given comments, for the panel's counts. */
export function listCommentReactions(
  commentIds: readonly string[],
  opts: { db?: LearningHubDB } = {},
): Array<{ commentId: string; userId: string; emoji: string; createdAt: number }> {
  if (commentIds.length === 0) return []
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(commentReactions)
    .where(inArray(commentReactions.commentId, [...commentIds]))
    .all()
}
