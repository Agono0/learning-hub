/** Split from schema.ts — // ─── Plans and usage (bundle 9 slice 9e, spec 15.2/15.3) ──────────────────── */

import {
  sqliteTable as table,
  index,
  integer,
  primaryKey,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

// ─── Plans and usage (bundle 9 slice 9e, spec 15.2/15.3) ────────────────────
// Device-local by design (sync.ts SKIP_TABLES): entitlement and meter state is
// per-workspace hosted state mirrored locally; merging it from another device
// would double-count usage and could resurrect an expired grant.

/** The workspace's current plan inputs and the time they were resolved (ENT-002). */
export const workspaceEntitlements = table(
  'workspace_entitlements',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The local app has one workspace; the column exists so hosted rows join later. */
    workspaceId: text('workspace_id').notNull().default('local'),
    planId: text('plan_id').notNull().default('free'),
    /** EntitlementGrant[] (reason, author, expiry each). */
    grants: text('grants', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
    /** EntitlementRestriction[] (reason, author each). */
    restrictions: text('restrictions', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
    /** ISO time the inputs were last resolved against. */
    resolvedAt: text('resolved_at').notNull(),
    /** Where the inputs came from: 'billing', 'cache', 'fallback-free', 'local-default'. */
    source: text('source').notNull().default('local-default'),
    /** True once any trial was granted; a second trial is refused by default (ENT-005 rule 4). */
    hadTrial: integer('had_trial', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('workspace_entitlements_workspace_idx').on(t.workspaceId)],
)

/**
 * One row per (workspace, meter, window, member). The window end is stored so
 * a later config change cannot move an existing window (USE-002 rule 8).
 * memberId '' is the workspace-level row.
 */
export const usageMeters = table(
  'usage_meters',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull().default('local'),
    limitKey: text('limit_key').notNull(),
    windowStart: text('window_start').notNull(),
    /** Null for a level meter (storage, seats): no reset (USE-002 rule 7). */
    windowEnd: text('window_end'),
    memberId: text('member_id').notNull().default(''),
    value: integer('value').notNull().default(0),
    unit: text('unit').notNull(),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('usage_meters_key_window_member_idx').on(
      t.workspaceId,
      t.limitKey,
      t.windowStart,
      t.memberId,
    ),
  ],
)

/** Every correction, never a bare update (USE-005 rule 1). */
export const usageCorrections = table(
  'usage_corrections',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull().default('local'),
    limitKey: text('limit_key').notNull(),
    windowStart: text('window_start'),
    oldValue: integer('old_value').notNull(),
    newValue: integer('new_value').notNull(),
    reason: text('reason').notNull(),
    author: text('author').notNull(),
    /** 'support' or 'repair-job' (USE-005 rule 2). */
    source: text('source').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('usage_corrections_key_idx').on(t.workspaceId, t.limitKey)],
)

/** Audit row for every change to the limit table's values (ENT-001 rule 9). */
export const limitChanges = table(
  'limit_changes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    tableVersion: integer('table_version').notNull(),
    limitKey: text('limit_key').notNull(),
    field: text('field').notNull(),
    oldValue: text('old_value').notNull(),
    newValue: text('new_value').notNull(),
    reason: text('reason').notNull(),
    author: text('author').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('limit_changes_key_idx').on(t.limitKey)],
)

/** Point-in-time seat counts with the breakdown behind them (ENT-004 rule 8). */
export const seatCountSnapshots = table(
  'seat_count_snapshots',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull().default('local'),
    count: integer('count').notNull(),
    breakdown: text('breakdown', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
    takenAt: text('taken_at').notNull(),
  },
  (t) => [index('seat_count_snapshots_workspace_idx').on(t.workspaceId, t.takenAt)],
)

/**
 * Versioned limit values (LIM-001, spec 15.10): a change is a row with an
 * effective date, never an edit. `effectiveTo` is derived from the next row
 * by the core, not stored. The audit of who/why stays in `limit_changes`.
 */
export const limitVersions = table(
  'limit_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    limitKey: text('limit_key').notNull(),
    /** Serialized limit value ('unlimited' sentinel-safe, ENT-001 rule 7). */
    value: text('value').notNull(),
    unit: text('unit').notNull(),
    effectiveFrom: text('effective_from').notNull(),
    note: text('note').notNull(),
    author: text('author').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('limit_versions_key_from_idx').on(t.limitKey, t.effectiveFrom)],
)

/** Fired limit-approaching thresholds, once each per cycle (LMT-001 rule 1). */
export const limitWarnings = table(
  'limit_warnings',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull().default('local'),
    limitKey: text('limit_key').notNull(),
    /** The share of the limit that fired (0 < share <= 1). */
    share: real('share').notNull(),
    /** Billing-cycle window start the fire belongs to. */
    cycle: text('cycle').notNull(),
    /** The USE-001 count at firing time (LMT-001 rule 2). */
    usage: integer('usage').notNull(),
    limitValue: integer('limit_value').notNull(),
    firedAt: text('fired_at').notNull(),
  },
  (t) => [uniqueIndex('limit_warnings_unique_idx').on(t.workspaceId, t.limitKey, t.share, t.cycle)],
)

/** Banner dismissals, per member per threshold per cycle (LMT-002 rule 3). */
export const warningDismissals = table(
  'warning_dismissals',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull().default('local'),
    memberId: text('member_id').notNull().default('local'),
    limitKey: text('limit_key').notNull(),
    share: real('share').notNull(),
    cycle: text('cycle').notNull(),
    dismissedAt: text('dismissed_at').notNull(),
  },
  (t) => [
    uniqueIndex('warning_dismissals_unique_idx').on(
      t.workspaceId,
      t.memberId,
      t.limitKey,
      t.share,
      t.cycle,
    ),
  ],
)

/**
 * Limit-change notice sends (LIM-003): one row per workspace per send, plus
 * a row with `workspaceId` '' when a change affected nobody, so the absence
 * of a notice has an answer later (rule 4).
 */
export const noticeSends = table(
  'notice_sends',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** '' records "this change affected nobody" (LIM-003 rule 4). */
    workspaceId: text('workspace_id').notNull(),
    changeKey: text('change_key').notNull(),
    limitKey: text('limit_key').notNull(),
    oldValue: text('old_value').notNull(),
    newValue: text('new_value').notNull(),
    effectiveDate: text('effective_date').notNull(),
    /** 'scheduled' or 'date-changed' (LIM-003 rule 5). */
    cause: text('cause').notNull(),
    sentAt: text('sent_at').notNull(),
  },
  (t) => [index('notice_sends_change_idx').on(t.changeKey, t.workspaceId)],
)

/** Notice dismissal, remembered per admin (LIM-003 rule 2). */
export const noticeDismissals = table(
  'notice_dismissals',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull().default('local'),
    adminId: text('admin_id').notNull().default('local'),
    changeKey: text('change_key').notNull(),
    dismissedAt: text('dismissed_at').notNull(),
  },
  (t) => [uniqueIndex('notice_dismissals_unique_idx').on(t.workspaceId, t.adminId, t.changeKey)],
)

/** Over-limit enter/clear events; the state itself is computed (DGL-001 Data). */
export const overLimitEvents = table(
  'over_limit_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull().default('local'),
    /** 'entered' or 'cleared' (DGL-001 API section, DGL-003 rule 5). */
    kind: text('kind').notNull(),
    /** JSON map of limit key to usage at the event (DGL-003 rule 5). */
    usageJson: text('usage_json').notNull(),
    at: text('at').notNull(),
  },
  (t) => [index('over_limit_events_workspace_idx').on(t.workspaceId, t.at)],
)

// Bundle 2b: additive local pages. Legacy notes remain authoritative and unchanged.
export const pageWorkspaces = table('page_workspaces', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  /** The one region this workspace's content lives in (PRM-220). Fixed at creation. */
  region: text('region').notNull().default('us'),
  icon: text('icon'),
  createdAt: integer('created_at').notNull(),
  deletedAt: integer('deleted_at'),
  /**
   * Whether a shared page link in this workspace may open a guest session for a reader with no seat
   * (PRO-002). It lives here because the pages and their public links live here: the admin
   * `workspace_settings` table is keyed by the admin workspace, and a page workspace is not one.
   * On by default, so existing links keep working; an owner turns it off.
   */
  guestSessionsEnabled: integer('guest_sessions_enabled', { mode: 'boolean' })
    .notNull()
    .default(true),
})
export const workspacePages = table(
  'workspace_pages',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => pageWorkspaces.id),
    parentId: text('parent_id'),
    kind: text('kind').$type<'doc' | 'database' | 'row' | 'layout' | 'template'>().notNull(),
    title: text('title').notNull(),
    icon: text('icon'),
    cover: text('cover', { mode: 'json' }).$type<Record<string, unknown> | null>(),
    properties: text('properties', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    position: text('position').notNull(),
    locked: integer('locked', { mode: 'boolean' }).notNull().default(false),
    /** Chosen page width in px, 480 to 1200 (DSG-13500). Null means the default width. */
    width: integer('width'),
    /** The page's own footer line, at most 140 characters; null when none (DSG-14600). */
    footer: text('footer'),
    /** The day under the header line, YYYY-MM-DD; null when none (DSG-14201). */
    headerDate: text('header_date'),
    /**
     * An owner has marked this page no-copy (spec 09 COL-431 rule 4). Whole-page copy is blocked;
     * copying a search snippet of it stays allowed, because a snippet is what the search already
     * showed the reader.
     */
    noCopy: integer('no_copy', { mode: 'boolean' }).notNull().default(false),
    /**
     * PRM-103: the principal a page belongs to, so a member removal has somewhere
     * to move it. Null means the page belongs to the workspace, not to a person.
     */
    ownerPrincipalId: text('owner_principal_id'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    deletedAt: integer('deleted_at'),
    deletedRootId: text('deleted_root_id'),
  },
  (t) => [
    index('workspace_pages_owner_idx').on(t.workspaceId, t.ownerPrincipalId),
    index('workspace_pages_tree_idx').on(t.workspaceId, t.parentId, t.position),
  ],
)
/**
 * Share links (spec 11 PRM-010, PRM-100). The token itself is never stored: only its
 * sha256, so the table cannot be read back into a working address. `last_used_at` is
 * sampled by the reader route, not written on every request.
 */
export const shareLinks = table(
  'share_links',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    role: text('role').$type<'viewer' | 'commenter'>().notNull(),
    expiresAt: integer('expires_at'),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
    revokedAt: integer('revoked_at'),
    lastUsedAt: integer('last_used_at'),
  },
  (t) => [
    uniqueIndex('share_links_token_idx').on(t.tokenHash),
    index('share_links_page_idx').on(t.pageId),
  ],
)

export const workspacePageBodies = table('workspace_page_bodies', {
  pageId: text('page_id')
    .primaryKey()
    .references(() => workspacePages.id),
  blocks: text('blocks', { mode: 'json' }).$type<unknown[]>().notNull(),
  /** Immutable imported content, retained even if block conversion is imperfect. */
  legacyContent: text('legacy_content'),
  updatedAt: integer('updated_at').notNull(),
  /**
   * Set when `blocks` has been copied into `workspace_blocks`. Null means the JSON array is the
   * only copy. Every writer of `blocks` clears it and deletes the page's rows in the same transaction.
   */
  blocksMigratedAt: integer('blocks_migrated_at'),
  /**
   * The workspace vault epoch this row's content was written under (migration 622, ENC-294). A
   * trigger stamps it from the epoch in force on every insert and every rewrite, so every writer
   * produces it. 1 means the row predates the column, and the true epoch was never recorded.
   */
  vaultEpoch: integer('vault_epoch').notNull().default(1),
})
/**
 * One row per block (bundle 1b, BLK-001.1). Device-local like the other page tables: it is listed in
 * the sync skip list and the outbound cloud strip list. The primary key is (page_id, id) and not id
 * alone because a copied page body can carry the same block ids as its source.
 */
export const workspaceBlocks = table(
  'workspace_blocks',
  {
    id: text('id').notNull(),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    parentId: text('parent_id'),
    type: text('type').notNull(),
    props: text('props', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    text: text('text', { mode: 'json' }).$type<unknown[]>().notNull(),
    position: text('position').notNull(),
    /** The block's text direction (spec 09 COL-1210); null reads as auto. */
    dir: text('dir').$type<'auto' | 'ltr' | 'rtl' | null>(),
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
  (t) => [
    primaryKey({ columns: [t.pageId, t.id] }),
    index('workspace_blocks_page_parent_pos_idx').on(t.pageId, t.parentId, t.position),
    index('workspace_blocks_page_deleted_idx').on(t.pageId, t.deletedAt),
  ],
)
/**
 * Page history (bundle 6a). One row per stored version of a page body: a full snapshot at version 1
 * and every 50th version, deltas by block id between them. Device-local like the other page tables:
 * it is listed in the sync skip list and the outbound cloud strip list. `content_hash` ignores
 * createdAt and updatedAt; `checksum` covers the stored bytes.
 */
export const pageSnapshots = table(
  'page_snapshots',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    version: integer('version').notNull(),
    parentVersion: integer('parent_version'),
    kind: text('kind').$type<'full' | 'delta'>().notNull(),
    blocksJson: text('blocks_json').notNull(),
    removedIdsJson: text('removed_ids_json').notNull().default('[]'),
    propsJson: text('props_json').notNull(),
    contentHash: text('content_hash').notNull(),
    checksum: text('checksum').notNull(),
    bytes: integer('bytes').notNull(),
    authorId: text('author_id').notNull().default('local'),
    reason: text('reason').$type<'save' | 'restore' | 'baseline'>().notNull(),
    schemaVersion: integer('schema_version').notNull().default(1),
    pinned: integer('pinned').notNull().default(0),
    name: text('name'),
    createdAt: integer('created_at').notNull(),
    /**
     * The change digest this version stores (spec 04.39 PGS-505, migration 661): what it added,
     * removed, edited and changed in properties, counted once when the version was written. Null on
     * a version written before the column, so a reader treats those numbers as a floor.
     */
    changeCountsJson: text('change_counts_json'),
  },
  (t) => [
    uniqueIndex('page_snapshots_page_version_idx').on(t.pageId, t.version),
    index('page_snapshots_page_created_idx').on(t.pageId, t.createdAt),
  ],
)
/**
 * One row per person and page whose "since you last viewed" banner they dismissed (migration 661).
 * The dismissal is per person, never per page, and it only lasts until the next change: the banner
 * compares the newest change time with `dismissed_at` rather than storing a flag.
 */
export const pageChangeDismissals = table(
  'page_change_dismissals',
  {
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    principalId: text('principal_id').notNull(),
    dismissedAt: integer('dismissed_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.pageId, t.principalId] })],
)
/** One row per restore from page history: which version was written back and what it replaced. */
export const historyRestores = table('history_restores', {
  id: text('id').primaryKey(),
  pageId: text('page_id').notNull(),
  fromVersion: integer('from_version').notNull(),
  toVersion: integer('to_version').notNull(),
  scopeJson: text('scope_json').notNull(),
  actorId: text('actor_id').notNull().default('local'),
  createdAt: integer('created_at').notNull(),
})
/** One row per history purge sweep (migration 307): what went and how many bytes it freed. */
export const historyPurges = table(
  'history_purges',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id'),
    removedCount: integer('removed_count').notNull(),
    bytesFreed: integer('bytes_freed').notNull(),
    cause: text('cause').$type<'sweep' | 'settings'>().notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('history_purges_workspace_idx').on(t.workspaceId, t.createdAt)],
)
export const workspacePageAliases = table(
  'workspace_page_aliases',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => pageWorkspaces.id),
    alias: text('alias').notNull(),
    /**
     * The alias under the resolver's own rule (KNW-282, migration 711): case, spacing, Arabic letter
     * variants and diacritics collapse, so a clash is decided on what a typed link will match.
     * Null only on a row written by a path that has not filled it yet.
     */
    normalized: text('normalized'),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    legacyNoteId: integer('legacy_note_id'),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.alias] }),
    uniqueIndex('workspace_page_legacy_note_idx').on(t.legacyNoteId),
    index('workspace_page_aliases_page_idx').on(t.workspaceId, t.pageId),
    index('workspace_page_aliases_normalized_idx').on(t.workspaceId, t.normalized),
  ],
)
export const workspacePageLinks = table(
  'workspace_page_links',
  {
    sourcePageId: text('source_page_id')
      .notNull()
      .references(() => workspacePages.id),
    sourceBlockId: text('source_block_id').notNull(),
    occurrence: integer('occurrence').notNull(),
    targetPageId: text('target_page_id'),
    targetBlockId: text('target_block_id'),
    kind: text('kind').$type<'page' | 'block'>().notNull(),
    rawTarget: text('raw_target').notNull(),
    targetHeading: text('target_heading'),
    isEmbed: integer('is_embed', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [
    primaryKey({ columns: [t.sourceBlockId, t.occurrence] }),
    index('workspace_page_links_target_idx').on(t.targetPageId),
    // The primary key leads with the source BLOCK, so a read by source page could not use it
    // (#3159 row 12): dead-ends and the graph fingerprint both filter on the page.
    index('workspace_page_links_source_idx').on(t.sourcePageId),
  ],
)
