/** Split from schema.ts — // ─── Publishing a page to the web (PGS-290 to PGS-295, migration 427) ─────── */

import {
  sqliteTable as table,
  index,
  integer,
  primaryKey,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { pageWorkspaces, workspacePages } from './24-plans-and-usage-bundle-9-slice-9e-spec-15-2-'

// ─── Publishing a page to the web (PGS-290 to PGS-295, migration 427) ───────

/**
 * One row per page that has ever been published. A taken down row keeps its token hash, so
 * turning publish back on restores the same address and an address is never handed to a second
 * page. `parentPublication` records the page whose "children publish too" created this row.
 */
export const publishedPages = table(
  'published_pages',
  {
    pageId: text('page_id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    includeChildren: integer('include_children', { mode: 'boolean' }).notNull().default(false),
    searchIndex: integer('search_index', { mode: 'boolean' }).notNull().default(false),
    visibleProperties: text('visible_properties', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default([]),
    parentPublication: text('parent_publication'),
    publishedBy: text('published_by').notNull(),
    publishedAt: integer('published_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    expiresAt: integer('expires_at'),
    revokedAt: integer('revoked_at'),
    revokedBy: text('revoked_by'),
    revokedReason: text('revoked_reason'),
    reminderSentAt: integer('reminder_sent_at'),
  },
  (t) => [
    uniqueIndex('published_pages_token_hash_uq').on(t.tokenHash),
    index('published_pages_workspace_idx').on(t.workspaceId, t.revokedAt),
    index('published_pages_parent_idx').on(t.parentPublication),
  ],
)

/** The addresses this install has retired; a token can never come back on another page. */
export const publishedPageTokens = table('published_page_tokens', {
  tokenHash: text('token_hash').primaryKey(),
  pageId: text('page_id').notNull(),
  retiredAt: integer('retired_at').notNull(),
})

/** What a visitor reported about a published page, keyed by a reporter key, never an address. */
export const pageReports = table(
  'page_reports',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    pageId: text('page_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    reason: text('reason').notNull(),
    detail: text('detail'),
    reporterKey: text('reporter_key').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('page_reports_token_time_idx').on(t.tokenHash, t.createdAt),
    index('page_reports_page_idx').on(t.pageId),
  ],
)

/** A request to open a page, with the level asked for and the note that came with it. */
export const accessRequests = table(
  'access_requests',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    userId: text('user_id').notNull(),
    level: text('level').$type<'full' | 'edit' | 'comment' | 'view'>().notNull(),
    note: text('note').notNull(),
    state: text('state').$type<'open' | 'approved' | 'denied' | 'expired'>().notNull(),
    createdAt: integer('created_at').notNull(),
    decidedBy: text('decided_by'),
    decidedAt: integer('decided_at'),
  },
  (t) => [
    index('access_requests_page_idx').on(t.pageId, t.state),
    index('access_requests_user_idx').on(t.userId, t.createdAt),
  ],
)
export type AccessRequestRow = typeof accessRequests.$inferSelect

/** A person outside the workspace invited to one or more pages. */
export const pageGuests = table(
  'page_guests',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    email: text('email').notNull(),
    level: text('level').$type<'view' | 'comment' | 'edit'>().notNull(),
    /** Language the invite mail is written in. */
    language: text('language').$type<'en' | 'ar'>().notNull(),
    invitedBy: text('invited_by').notNull(),
    invitedAt: integer('invited_at').notNull(),
    expiresAt: integer('expires_at').notNull(),
    acceptedAt: integer('accepted_at'),
    removedAt: integer('removed_at'),
    /** Set once the person has an account and the guest became a member. */
    userId: text('user_id'),
  },
  (t) => [index('page_guests_workspace_idx').on(t.workspaceId, t.removedAt)],
)
export type PageGuestRow = typeof pageGuests.$inferSelect

/** Which pages a guest may open. */
export const guestPageAccess = table(
  'guest_page_access',
  {
    guestId: text('guest_id')
      .notNull()
      .references(() => pageGuests.id, { onDelete: 'cascade' }),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.guestId, t.pageId] })],
)
export type GuestPageAccessRow = typeof guestPageAccess.$inferSelect

/** One indexed link occurrence (KNW-242): no page body, no snippet. */
export const linkIndexRows = table(
  'link_index_rows',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    targetKind: text('target_kind')
      .$type<'page' | 'block' | 'heading' | 'alias' | 'card'>()
      .notNull(),
    targetId: text('target_id').notNull(),
    linkType: text('link_type').$type<'link' | 'embed' | 'mention'>().notNull(),
    context: text('context').notNull(),
    displayText: text('display_text').notNull(),
    line: integer('line').notNull(),
    contentHash: text('content_hash').notNull(),
    /** Which step of the fixed resolution order matched (KNW-247). */
    resolvedKind: text('resolved_kind').$type<
      'page-id' | 'block-id' | 'heading-id' | 'alias' | 'title' | 'none' | 'card-id'
    >(),
    /** The text the person typed, kept so a rename needs no re-parse. */
    typedTarget: text('typed_target'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('link_index_rows_page_idx').on(t.workspaceId, t.pageId),
    index('link_index_rows_target_idx').on(t.workspaceId, t.targetId),
    /** One card's references are read by kind and id (KNW-320, migration 712). */
    index('link_index_rows_card_idx').on(t.workspaceId, t.targetKind, t.targetId),
  ],
)
export type LinkIndexRow = typeof linkIndexRows.$inferSelect

/** One row per workspace: when the index was built and the body hash of each page. */
export const linkIndexState = table('link_index_state', {
  workspaceId: text('workspace_id').primaryKey(),
  builtAt: integer('built_at'),
  lastRunAt: integer('last_run_at'),
  /** The application index version this index was built with (KNW-243 rule 4); null when unknown. */
  indexVersion: integer('index_version'),
  contentHashes: text('content_hashes', { mode: 'json' }).$type<Record<string, string>>().notNull(),
  updatedAt: integer('updated_at').notNull(),
})
export type LinkIndexStateRow = typeof linkIndexState.$inferSelect

/** Quarantined index rows (spec 05 KNW-244): evidence a repair set aside, never served. */
export const linkIndexQuarantine = table(
  'link_index_quarantine',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    rowKey: text('row_key').notNull(),
    pageId: text('page_id'),
    reason: text('reason').notNull(),
    payload: text('payload').notNull(),
    quarantinedAt: integer('quarantined_at').notNull(),
  },
  (t) => [index('link_index_quarantine_workspace_idx').on(t.workspaceId, t.quarantinedAt)],
)
/**
 * Page permission settings (PGS-321, PGS-322). A separate table rather than columns on
 * `workspace_pages`, which other lanes own: this lane never edits that shared table.
 */
export const pagePermissionSettings = table('page_permission_settings', {
  pageId: text('page_id')
    .primaryKey()
    .references(() => workspacePages.id),
  /** False once the page stops following its parent. */
  inheritPermissions: integer('inherit_permissions', { mode: 'boolean' }).notNull().default(true),
  linkState: text('link_state').$type<'off' | 'workspace' | 'anyone'>().notNull().default('off'),
  linkLevel: text('link_level').$type<'view' | 'comment'>().notNull().default('view'),
  linkAddress: text('link_address'),
  updatedAt: integer('updated_at').notNull(),
})
export type PagePermissionSettingsRow = typeof pagePermissionSettings.$inferSelect

/**
 * Direct share rows (PGS-320, PGS-322): one person's level on one page, which the share dialog
 * lists and an approved access request writes. Inherited rows are not stored here; they are read
 * from the parent chain, so a break copies nothing and a restore deletes nothing.
 */
/** The search index over shared content (spec 09 COL-122). Derived, per device, never synced. */
export const pageSearchIndex = table(
  'page_search_index',
  {
    pageId: text('page_id').notNull(),
    blockId: text('block_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    /** What the row came from: a block, a comment, or an attachment's extracted text. */
    kind: text('kind').$type<'block' | 'comment' | 'attachment'>().notNull(),
    text: text('text').notNull(),
    updatedAt: integer('updated_at').notNull(),
    /** Whether the row is the learner's own content or shared content (COL-120). */
    visibilityScope: text('visibility_scope')
      .$type<'shared' | 'mine'>()
      .notNull()
      .default('shared'),
    /** Set when the row is in the trash: searched only when the toggle includes it. */
    trashed: integer('trashed', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [
    primaryKey({ columns: [t.pageId, t.blockId, t.kind] }),
    index('page_search_index_workspace_idx').on(t.workspaceId, t.pageId),
    index('page_search_index_scope_idx').on(t.workspaceId, t.visibilityScope, t.trashed),
  ],
)
export type PageSearchIndexRow = typeof pageSearchIndex.$inferSelect

/** When the index was last written, when the content last changed, and which shape it used. */
export const searchIndexState = table('search_index_state', {
  id: text('id').primaryKey(),
  indexVersion: integer('index_version').notNull().default(1),
  lastIndexedAt: integer('last_indexed_at'),
  lastContentChangeAt: integer('last_content_change_at'),
  lastError: text('last_error'),
})
export type SearchIndexStateRow = typeof searchIndexState.$inferSelect
export const pageGrantChanges = table(
  'page_grant_changes',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id').notNull(),
    principalId: text('principal_id').notNull(),
    actorId: text('actor_id').notNull(),
    kind: text('kind').$type<'extended' | 'ended'>().notNull(),
    oldEnd: integer('old_end'),
    newEnd: integer('new_end'),
    at: integer('at').notNull(),
  },
  (t) => [index('page_grant_changes_page_idx').on(t.pageId, t.at)],
)

export type PageGrantChangeRow = typeof pageGrantChanges.$inferSelect

export const pageSeenState = table(
  'page_seen_state',
  {
    pageId: text('page_id').notNull(),
    principalId: text('principal_id').notNull(),
    seenAt: integer('seen_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.pageId, t.principalId] })],
)

export type PageSeenStateRow = typeof pageSeenState.$inferSelect

export const pageBlockEdits = table(
  'page_block_edits',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id').notNull(),
    blockId: text('block_id').notNull(),
    principalId: text('principal_id').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [index('page_block_edits_page_idx').on(t.pageId, t.at)],
)

export type PageBlockEditRow = typeof pageBlockEdits.$inferSelect

export const pageShareGrants = table(
  'page_share_grants',
  {
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id, { onDelete: 'cascade' }),
    principalId: text('principal_id').notNull(),
    level: text('level').$type<'full' | 'edit' | 'comment' | 'view'>().notNull().default('view'),
    /**
     * The role this row gives (PRM-004). NULL on rows written before migration 504; those resolve
     * from `level` through `grantRoleForLevel`, so a pre-504 row and a fresh write agree.
     */
    role: text('role').$type<'admin' | 'editor' | 'commenter' | 'viewer'>(),
    /** 'page' applies to this page; 'tree' applies to it and its descendants (PRM-004). */
    scope: text('scope').$type<'page' | 'tree'>().notNull().default('page'),
    /** 'allow' or 'deny'; a deny at a scope beats every allow at the same scope (PRM-006). */
    effect: text('effect').$type<'allow' | 'deny'>().notNull().default('allow'),
    /** 'user' or 'group'. Only 'user' is written today; PRM-008 has no group table yet. */
    principalKind: text('principal_kind').$type<'user' | 'group'>().notNull().default('user'),
    /**
     * Absolute epoch ms, or null for a permanent grant. An expired row is ignored at read
     * (PRM-004 rule 6); a grant that ends on its own carries the epoch ms it ends at (COL-1170).
     */
    expiresAt: integer('expires_at'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.pageId, t.principalId] }),
    index('page_share_grants_principal_idx').on(t.principalId),
  ],
)
export type PageShareGrantRow = typeof pageShareGrants.$inferSelect
/**
 * The people a page workspace holds besides its owner (spec 11 PRM-004, PRM-006).
 *
 * A page workspace is a different table from a tenant `workspaces` row and had no members at all:
 * `workspace_members.workspace_id` references `workspaces.id`, so the only principal that could
 * reach a page was the install owner. Sharing a page therefore recorded a row in a dialog and
 * changed nothing, because there was nobody else to admit. This table is that missing membership:
 * one row per person in a page workspace, with the workspace-level role the resolver starts from.
 *
 * `principal_id` is an account actor id, the same id `workspace_members.actor_id` carries, so a
 * session resolves to exactly one principal in both worlds.
 */
export const pageWorkspaceMembers = table(
  'page_workspace_members',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => pageWorkspaces.id, { onDelete: 'cascade' }),
    principalId: text('principal_id').notNull(),
    /** The workspace role this person holds here. Ownership stays with the install owner. */
    role: text('role').$type<'admin' | 'editor' | 'commenter' | 'viewer'>().notNull(),
    /** 'active' seats; 'suspended' keeps the row and admits nobody. */
    state: text('state').$type<'active' | 'suspended'>().notNull().default('active'),
    addedAt: integer('added_at').notNull(),
    addedBy: text('added_by'),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.principalId] }),
    index('page_workspace_members_principal_idx').on(t.principalId),
  ],
)
export type PageWorkspaceMemberRow = typeof pageWorkspaceMembers.$inferSelect
/**
 * Agenda skips (spec 35, AGD-114): the soft agenda rows a learner hid for one agenda day (UTC day
 * key). The key changes at midnight, so a skip ends by itself. Device-local, not synced.
 */
export const agendaSkips = table(
  'agenda_skips',
  {
    dayKey: text('day_key').notNull(),
    kind: text('kind').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.dayKey, t.kind] })],
)
export type AgendaSkipRow = typeof agendaSkips.$inferSelect
/**
 * The stored quote of the day (spec 34, QTS-505): the quote id chosen for one day key, so adding,
 * deleting or syncing quotes mid-day cannot change the day's pick. Device-local, not synced: the
 * id is a local row id and a sync would hand another device an id it does not have.
 */
export const quoteOfDay = table('quote_of_day', {
  dayKey: text('day_key').primaryKey(),
  quoteId: integer('quote_id').notNull(),
  createdAt: integer('created_at').notNull(),
})
export type QuoteOfDayRow = typeof quoteOfDay.$inferSelect
