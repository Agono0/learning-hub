/** Split from schema.ts — // ─── Vault attachments, canvases and import runs (PR D, migration 063) ────── */

import { sqliteTable as table, index, integer, primaryKey, text } from 'drizzle-orm/sqlite-core'
import { pageWorkspaces, workspacePages } from './24-plans-and-usage-bundle-9-slice-9e-spec-15-2-'
import type { CanvasDoc } from '@learning-hub/core/vault/canvas-model'

// ─── Vault attachments, canvases and import runs (PR D, migration 063) ──────
//
// All four tables are device-local (sync.ts SKIP_TABLES). Bytes are base64 text
// because the schema has no blob column type; `workspace_file_blobs` is the one
// place to swap for real file storage later.

export const workspaceFileBlobs = table('workspace_file_blobs', {
  hash: text('hash').primaryKey(),
  bytes: integer('bytes').notNull(),
  dataBase64: text('data_base64').notNull(),
  createdAt: integer('created_at').notNull(),
})

export const workspaceFiles = table(
  'workspace_files',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => pageWorkspaces.id),
    name: text('name').notNull(),
    mime: text('mime').notNull(),
    bytes: integer('bytes').notNull(),
    hash: text('hash')
      .notNull()
      .references(() => workspaceFileBlobs.hash),
    createdAt: integer('created_at').notNull(),
    deletedAt: integer('deleted_at'),
    /**
     * The workspace vault epoch this row's content was written under (migration 622, ENC-294). A
     * trigger stamps it from the epoch in force on every insert and every rewrite, so every writer
     * produces it. 1 means the row predates the column, and the true epoch was never recorded.
     */
    vaultEpoch: integer('vault_epoch').notNull().default(1),
  },
  (t) => [index('workspace_files_workspace_idx').on(t.workspaceId, t.deletedAt)],
)
export type WorkspaceFileRow = typeof workspaceFiles.$inferSelect

export const workspaceCanvases = table(
  'workspace_canvases',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => pageWorkspaces.id),
    title: text('title').notNull(),
    doc: text('doc', { mode: 'json' }).$type<CanvasDoc>().notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    deletedAt: integer('deleted_at'),
    /**
     * The workspace vault epoch this row's content was written under (migration 622, ENC-294). A
     * trigger stamps it from the epoch in force on every insert and every rewrite, so every writer
     * produces it. 1 means the row predates the column, and the true epoch was never recorded.
     */
    vaultEpoch: integer('vault_epoch').notNull().default(1),
  },
  (t) => [index('workspace_canvases_workspace_idx').on(t.workspaceId, t.deletedAt)],
)
export type WorkspaceCanvasRow = typeof workspaceCanvases.$inferSelect

export const vaultImportRuns = table('vault_import_runs', {
  id: text('id').primaryKey(),
  workspaceId: text('workspace_id')
    .notNull()
    .references(() => pageWorkspaces.id),
  pageIds: text('page_ids', { mode: 'json' }).$type<string[]>().notNull(),
  fileIds: text('file_ids', { mode: 'json' }).$type<string[]>().notNull(),
  canvasIds: text('canvas_ids', { mode: 'json' }).$type<string[]>().notNull(),
  overwrittenIds: text('overwritten_ids', { mode: 'json' }).$type<string[]>().notNull(),
  summary: text('summary', { mode: 'json' }).$type<Record<string, number>>().notNull(),
  stamp: integer('stamp').notNull(),
  createdAt: integer('created_at').notNull(),
  undoneAt: integer('undone_at'),
})
export type VaultImportRunRow = typeof vaultImportRuns.$inferSelect

/* ─────────────── Collaboration: comments, suggestions, sharing, link index ───────────────
 * Spec 04 PGS-310 to PGS-325 and spec 05 KNW-240 to KNW-250. These live in their own tables so
 * the shared page tables stay untouched by this lane. Fresh databases get them from
 * schema-ddl; existing databases get them from migrations 070 to 075.
 */

/** One comment thread: inline when `blockId` is set, the page footer discussion when it is null. */
export const commentThreads = table(
  'comment_threads',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    /** Null for the page level discussion, which has no anchor. */
    blockId: text('block_id'),
    /** Code point offsets into the block text; null for the footer discussion. */
    startOffset: integer('start_offset'),
    endOffset: integer('end_offset'),
    /** Text as written at anchor time, at most 200 characters. */
    quote: text('quote'),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
    resolvedAt: integer('resolved_at'),
    resolvedBy: text('resolved_by'),
    /** Set when an edit removed the anchored text; the thread waits for a reanchor. */
    orphanedAt: integer('orphaned_at'),
    deletedAt: integer('deleted_at'),
  },
  (t) => [
    index('comment_threads_page_idx').on(t.pageId, t.resolvedAt),
    index('comment_threads_block_idx').on(t.blockId),
  ],
)
export type CommentThreadRow = typeof commentThreads.$inferSelect

/** One comment in a thread. `replyToId` is only used by the flat footer discussion. */
export const commentComments = table(
  'comment_comments',
  {
    id: text('id').primaryKey(),
    threadId: text('thread_id')
      .notNull()
      .references(() => commentThreads.id, { onDelete: 'cascade' }),
    /** The top level comment a footer reply answers, so replies never nest deeper than one. */
    replyToId: text('reply_to_id'),
    body: text('body').notNull(),
    authorId: text('author_id').notNull(),
    createdAt: integer('created_at').notNull(),
    editedAt: integer('edited_at'),
    deletedAt: integer('deleted_at'),
    /** Set when a moderator hid the comment; readers stop seeing it (spec 09 COL-026). */
    hiddenAt: integer('hidden_at'),
    hiddenBy: text('hidden_by'),
    hideReason: text('hide_reason'),
    /** Up to five previous bodies for moderators, newest last, never shown to readers. */
    previousVersionsJson: text('previous_versions_json'),
  },
  (t) => [index('comment_comments_thread_idx').on(t.threadId, t.createdAt)],
)
export type CommentCommentRow = typeof commentComments.$inferSelect

/** One reader's report of a comment; page admins hear about it, the author does not. */
export const commentReports = table(
  'comment_reports',
  {
    id: text('id').primaryKey(),
    commentId: text('comment_id')
      .notNull()
      .references(() => commentComments.id, { onDelete: 'cascade' }),
    reporterId: text('reporter_id').notNull(),
    reason: text('reason').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('comment_reports_comment_idx').on(t.commentId)],
)
export type CommentReportRow = typeof commentReports.$inferSelect

/** One reaction per person per comment per emoji, so a merge is a set union (COL-027). */
export const commentReactions = table(
  'comment_reactions',
  {
    commentId: text('comment_id')
      .notNull()
      .references(() => commentComments.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    emoji: text('emoji').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.commentId, t.userId, t.emoji] }),
    index('comment_reactions_comment_idx').on(t.commentId),
  ],
)
export type CommentReactionRow = typeof commentReactions.$inferSelect

/** A person mentioned in a comment, with the time the notification went out. */
export const commentMentions = table(
  'comment_mentions',
  {
    commentId: text('comment_id')
      .notNull()
      .references(() => commentComments.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    notifiedAt: integer('notified_at'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.commentId, t.userId] })],
)
export type CommentMentionRow = typeof commentMentions.$inferSelect

/** One approval rule per page (spec 09 COL-038). */
export const reviewRules = table(
  'review_rules',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    requiredApprovals: integer('required_approvals').notNull(),
    /** JSON array of reviewer ids. */
    reviewerIds: text('reviewer_ids').notNull(),
    selfApproval: integer('self_approval').notNull().default(0),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('review_rules_page_idx').on(t.pageId)],
)

export type ReviewRuleRow = typeof reviewRules.$inferSelect

/** One decision on one page version (spec 09 COL-038). */
export const reviewApprovals = table(
  'review_approvals',
  {
    id: text('id').primaryKey(),
    ruleId: text('rule_id')
      .notNull()
      .references(() => reviewRules.id),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    versionHash: text('version_hash').notNull(),
    reviewerId: text('reviewer_id').notNull(),
    /** approved or rejected. */
    decision: text('decision').notNull(),
    comment: text('comment'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('review_approvals_page_idx').on(t.pageId, t.versionHash),
    index('review_approvals_rule_idx').on(t.ruleId, t.reviewerId),
  ],
)

export type ReviewApprovalRow = typeof reviewApprovals.$inferSelect
/** One collaboration digest that went out (spec 09 COL-039). */
export const digestRuns = table(
  'digest_runs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    periodStart: integer('period_start').notNull(),
    periodEnd: integer('period_end').notNull(),
    eventCount: integer('event_count').notNull(),
    sentAt: integer('sent_at').notNull(),
  },
  (t) => [index('digest_runs_user_idx').on(t.userId, t.periodEnd)],
)

export type DigestRunRow = typeof digestRuns.$inferSelect

/** One collaboration event a digest carried (spec 09 COL-039 rule 5). */
export const digestDeliveries = table(
  'digest_deliveries',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    /** The feed's key for the event, so any source table can supply one. */
    eventKey: text('event_key').notNull(),
    runId: text('run_id').notNull(),
    deliveredAt: integer('delivered_at').notNull(),
  },
  (t) => [index('digest_deliveries_user_idx').on(t.userId, t.eventKey)],
)

export type DigestDeliveryRow = typeof digestDeliveries.$inferSelect
/** A reader's mark on a thread: the newest activity they have seen (spec 09 COL-029). */
export const commentInboxState = table(
  'comment_inbox_state',
  {
    userId: text('user_id').notNull(),
    threadId: text('thread_id')
      .notNull()
      .references(() => commentThreads.id, { onDelete: 'cascade' }),
    /** Null means marked read before any activity, which the unread rule reads as time zero. */
    readAt: integer('read_at'),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.threadId] }),
    index('comment_inbox_state_thread_idx').on(t.threadId),
  ],
)
export type CommentInboxStateRow = typeof commentInboxState.$inferSelect

/** A watched page's new threads join the reader's inbox without a mention. */
export const commentPageWatches = table(
  'comment_page_watches',
  {
    userId: text('user_id').notNull(),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.pageId] }),
    index('comment_page_watches_page_idx').on(t.pageId),
  ],
)
export type CommentPageWatchRow = typeof commentPageWatches.$inferSelect

/** One suggestion: an insert or a delete proposed against a block range. */
export const pageSuggestions = table(
  'page_suggestions',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    blockId: text('block_id').notNull(),
    // The suggestion model (core `collaboration/suggesting`) carries a replace as well as an
    // insert and a delete, and a replace names the text that takes the struck range's place.
    kind: text('kind').$type<'insert' | 'delete' | 'replace'>().notNull(),
    payload: text('payload', { mode: 'json' })
      .$type<{ startOffset: number; endOffset: number; text: string; replacement?: string }>()
      .notNull(),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    state: text('state').$type<'open' | 'accepted' | 'rejected' | 'stale'>().notNull(),
    decidedBy: text('decided_by'),
    decidedAt: integer('decided_at'),
    baseRevision: integer('base_revision').notNull(),
  },
  (t) => [index('page_suggestions_page_idx').on(t.pageId, t.state)],
)
export type PageSuggestionRow = typeof pageSuggestions.$inferSelect
