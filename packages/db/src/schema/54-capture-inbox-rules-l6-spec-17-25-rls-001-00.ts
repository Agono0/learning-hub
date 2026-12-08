/** Split from schema.ts — // ─── Capture: inbox rules (L6, spec 17.25 RLS-001/002, migration 230) ─────── */

import {
  sqliteTable as table,
  index,
  integer,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'
import { canvases } from './10-ai-canvas-chat'
import { pageWorkspaces } from './24-plans-and-usage-bundle-9-slice-9e-spec-15-2-'
import type { MergeRecord } from '@learning-hub/core/capture/organize-merge'

// ─── Capture: inbox rules (L6, spec 17.25 RLS-001/002, migration 230) ───────

/**
 * One inbox rule per row, keyed by `ruleKey` (the core rule id, `rule_<n>`): the unique index and
 * the sync natural key `rule:<ruleKey>` let the same rule merge across devices (RLS-002 rule 6).
 * `position` is the list order, which is the run order (RLS-001 rule 4). A rule is one condition
 * and one action; the allowed values are the core `RuleConditionType` and `RuleActionType` unions.
 */
export const captureRules = table(
  'capture_rules',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The core rule id; the uniqueness and sync-merge key. */
    ruleKey: text('rule_key').notNull(),
    conditionType: text('condition_type').notNull(), // 'source' | 'contains' | 'has-tag'
    conditionValue: text('condition_value').notNull(),
    actionType: text('action_type').notNull(), // 'add-tag' | 'file-to-course' | 'pin'
    actionValue: text('action_value').notNull().default(''),
    /** Paused rules stay listed and do nothing (RLS-002 rule 5). */
    enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
    position: integer('position').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    /** Tombstone: set when the rule is deleted, so sync carries the deletion across devices. */
    deletedAt: text('deleted_at'),
  },
  // Partial: only live rows hold the key, so a tombstoned rule's key can be recreated.
  (t) => [
    uniqueIndex('capture_rules_rule_key_uq')
      .on(t.ruleKey)
      .where(sql`"deleted_at" IS NULL`),
  ],
)
export type CaptureRuleRow = typeof captureRules.$inferSelect

/**
 * The rule application log (RLS-002 rules 3 and 4): the newest 100 entries device-wide, each with
 * the before-state of the one field its action changed, so undo restores exactly the last run of
 * one rule and never a later rule's work. Device-local audit: the integrator adds this table to
 * the sync SKIP list (undo of a remote device makes no sense here).
 */
export const captureRuleLog = table(
  'capture_rule_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    captureId: integer('capture_id').notNull(),
    ruleKey: text('rule_key').notNull(),
    actionType: text('action_type').notNull(),
    actionValue: text('action_value').notNull().default(''),
    tagsBefore: text('tags_before', { mode: 'json' }).$type<string[]>(),
    courseBefore: text('course_before'),
    pinnedBefore: integer('pinned_before', { mode: 'boolean' }),
    appliedAt: text('applied_at').notNull(),
    /** All entries of one run share this stamp; undo selects the rule's newest runId. */
    runId: text('run_id').notNull(),
  },
  (t) => [index('capture_rule_log_capture_idx').on(t.captureId)],
)
export type CaptureRuleLogRow = typeof captureRuleLog.$inferSelect

/**
 * Source library (migration 524, spec 17.29 REF-001). One row per document, link or book that
 * captures come from. `urlKey` is the core `urlKey` of `url`, kept for duplicate detection.
 */
export const captureSources = table(
  'capture_sources',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    kind: text('kind').notNull().default('web'), // 'web' | 'book' | 'article' | 'document'
    title: text('title').notNull(),
    authors: text('authors', { mode: 'json' }).$type<string[]>(),
    year: integer('year'),
    url: text('url'),
    urlKey: text('url_key'),
    publisher: text('publisher'),
    container: text('container'),
    doi: text('doi'),
    isbn: text('isbn'),
    pages: text('pages'),
    captureIds: text('capture_ids', { mode: 'json' }).$type<number[]>(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    /** Tombstone so sync carries the deletion. */
    deletedAt: text('deleted_at'),
  },
  (t) => [index('capture_sources_url_key_idx').on(t.urlKey)],
)
export type CaptureSourceRow = typeof captureSources.$inferSelect

/** Merge audit (migration 524, spec 17.26 MSC-001): the core MergeRecord as JSON, so undo needs nothing else. */
export const captureMerges = table(
  'capture_merges',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    mergeKey: text('merge_key').notNull(),
    record: text('record', { mode: 'json' }).$type<MergeRecord>().notNull(),
    /** The note the merge produced; undo removes it. */
    noteId: integer('note_id'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    undoneAt: text('undone_at'),
  },
  (t) => [uniqueIndex('capture_merges_key_uq').on(t.mergeKey)],
)
export type CaptureMergeRow = typeof captureMerges.$inferSelect
/**
 * Saved graph filters (spec 05.22 KNW-360 data). Scope is personal or workspace; the filter model
 * itself lives in `@learning-hub/core/knowledge-graph/filter`. Added by lane 7, migration 193.
 */
export const graphFilters = table('graph_filters', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull(),
  name: text('name').notNull(),
  filterJson: text('filter_json', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
  scope: text('scope').$type<'personal' | 'workspace'>().notNull().default('personal'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})
export type GraphFilterRow = typeof graphFilters.$inferSelect

/**
 * Saved graph views (spec 05.22 KNW-363/364 data): filter, groups, depth, direction, display
 * options and the layout seed - never node positions. One preset can be the default for the graph
 * view and one for the local graph, per owner and workspace. Added by lane 7, migration 193.
 */
export const graphPresets = table(
  'graph_presets',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => pageWorkspaces.id),
    ownerId: text('owner_id').notNull(),
    name: text('name').notNull(),
    filterJson: text('filter_json', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    groupsJson: text('groups_json', { mode: 'json' }).$type<unknown[]>().notNull(),
    depth: integer('depth').notNull().default(2),
    direction: text('direction').$type<'in' | 'out' | 'both'>().notNull().default('both'),
    displayJson: text('display_json', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    layoutSeed: text('layout_seed'),
    scope: text('scope').$type<'personal' | 'workspace'>().notNull().default('personal'),
    isDefaultGraph: integer('is_default_graph', { mode: 'boolean' }).notNull().default(false),
    isDefaultLocal: integer('is_default_local', { mode: 'boolean' }).notNull().default(false),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [
    // KNW-363 rule 2: names are unique per person.
    uniqueIndex('graph_presets_owner_name_uq').on(t.ownerId, t.name),
    index('graph_presets_workspace_idx').on(t.workspaceId, t.ownerId),
  ],
)
export type GraphPresetRow = typeof graphPresets.$inferSelect

/**
 * Canvas views (migration 195, spec 05.46 KNW-593): a saved position and
 * zoom with a name, shared with the board (rule 5). Synced with its
 * canvas; the natural key is (canvas_id, name), and updatedAt/deletedAt
 * order the sync. At most 20 views per canvas, names 1-40 characters,
 * unique per canvas (repo enforces).
 */
export const canvasViews = table(
  'canvas_views',
  {
    id: text('id').primaryKey(),
    canvasId: integer('canvas_id')
      .notNull()
      .references(() => canvases.id),
    name: text('name').notNull(),
    x: real('x').notNull(),
    y: real('y').notNull(),
    zoom: real('zoom').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    // Live rows only: a soft-deleted view never blocks reusing its name.
    // Migration 195 drop-then-creates the same predicate on existing databases.
    uniqueIndex('canvas_views_canvas_name_uq')
      .on(t.canvasId, t.name)
      .where(sql`deleted_at IS NULL`),
  ],
)
export type CanvasViewRow = typeof canvasViews.$inferSelect

/**
 * Tag registry (spec 04.02 PGS-050, migration 196): one row per distinct tag
 * name across inline `#tag` text, page tag properties and database
 * multi-select tags. `nameNormalized` is the uniqueness and sync natural key
 * (case folded, Arabic variants folded); `displayName` keeps the user's exact
 * characters. The unique index is partial in the migration (live rows only);
 * schema-ddl drops WHERE clauses, so the migration replaces the full index
 * this declaration produces. Deletes are tombstones (`deletedAt`) so sync can
 * carry them, and `updatedAt` is the last-write-wins clock.
 */
export const tags = table(
  'tags',
  {
    id: text('id').primaryKey(),
    nameNormalized: text('name_normalized').notNull(),
    displayName: text('display_name').notNull(),
    color: text('color'),
    description: text('description'),
    parentId: text('parent_id'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('tags_name_normalized_uq')
      .on(t.nameNormalized)
      .where(sql`"deleted_at" IS NULL`),
    index('tags_parent_idx').on(t.parentId),
  ],
)
export type TagRow = typeof tags.$inferSelect

/**
 * One row per tag usage on a target (card, quote, idea, quick capture, and
 * later page blocks). The natural key is (tagId, targetKind, targetId),
 * unique over live rows only (migration 196). Tombstoned with the same sync
 * rules as the registry itself.
 */
export const tagLinks = table(
  'tag_links',
  {
    id: text('id').primaryKey(),
    tagId: text('tag_id').notNull(),
    targetKind: text('target_kind').notNull(),
    targetId: text('target_id').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('tag_links_natural_uq')
      .on(t.tagId, t.targetKind, t.targetId)
      .where(sql`"deleted_at" IS NULL`),
    index('tag_links_target_idx').on(t.targetKind, t.targetId),
  ],
)
export type TagLinkRow = typeof tagLinks.$inferSelect

/**
 * Paired devices (migration 241, spec 26). One row per peer install this device paired with. Device-local:
 * on the sync skip list. A paired device is a sync peer, never an owner.
 */
export const pairedDevices = table(
  'paired_devices',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    deviceId: text('device_id').notNull(),
    name: text('name').notNull(),
    platform: text('platform').notNull(),
    appVersion: text('app_version').notNull(),
    fingerprint: text('fingerprint').notNull(),
    pairedAt: text('paired_at').notNull(),
    lastSeenAt: text('last_seen_at'),
    revokedAt: text('revoked_at'),
  },
  (t) => [uniqueIndex('paired_devices_device_uq').on(t.deviceId)],
)
export type PairedDeviceRow = typeof pairedDevices.$inferSelect

/**
 * Journal privacy (migration 332, spec 33.05 JRA-503): one row, id 1. `searchEnabled` is false until the
 * person opts in; while false, journal text stays out of global search, embeddings and MCP search.
 * Device-local (sync skip list).
 */
export const journalPrivacy = table('journal_privacy', {
  id: integer('id').primaryKey(),
  searchEnabled: integer('search_enabled', { mode: 'boolean' }).notNull().default(false),
  noticeSeen: integer('notice_seen', { mode: 'boolean' }).notNull().default(false),
  updatedAt: text('updated_at').notNull(),
})
export type JournalPrivacyRow = typeof journalPrivacy.$inferSelect

/**
 * Plan-change requests (migration 319, spec 15.36 PLC-001 to PLC-003): a member asks the owner for a bigger
 * plan because a limit bit. One open row per member per limit (partial unique index). The decision keeps the
 * price facts as the owner saw them. A request is a hosted workspace record, so it sits on the sync skip list.
 */
export const planChangeRequests = table(
  'plan_change_requests',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    memberId: text('member_id').notNull(),
    limitKey: text('limit_key').notNull(),
    reason: text('reason').notNull(),
    planTo: text('plan_to').notNull(),
    state: text('state').$type<'open' | 'approved' | 'declined' | 'expired' | 'moot'>().notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    expiresAt: text('expires_at').notNull(),
    decidedBy: text('decided_by'),
    decidedAt: text('decided_at'),
    decisionNote: text('decision_note'),
    decisionFacts: text('decision_facts', { mode: 'json' }).$type<unknown>(),
  },
  (t) => [
    index('plan_change_requests_ws_idx').on(t.workspaceId, t.createdAt),
    uniqueIndex('plan_change_requests_open_uq')
      .on(t.workspaceId, t.memberId, t.limitKey)
      .where(sql`"state" = 'open'`),
  ],
)
export type PlanChangeRequestRow = typeof planChangeRequests.$inferSelect
/**
 * Mention ignores (migration 289, spec 05 KNW-311): an unlinked mention the person chose to hide,
 * by one text (`match`) or for every match of the target on the page (`target`).
 */
export const mentionIgnores = table(
  'mention_ignores',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    sourcePageId: text('source_page_id').notNull(),
    targetPageId: text('target_page_id').notNull(),
    scope: text('scope').$type<'match' | 'target'>().notNull(),
    matchText: text('match_text').notNull().default(''),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('mention_ignores_uq').on(
      t.workspaceId,
      t.sourcePageId,
      t.targetPageId,
      t.scope,
      t.matchText,
    ),
    index('mention_ignores_source_idx').on(t.workspaceId, t.sourcePageId),
  ],
)
export type MentionIgnoreRow = typeof mentionIgnores.$inferSelect

/** The last vault link report of a workspace (migration 290, spec 05 KNW-160 rule 5). A cache. */
export const linkStatsCache = table('link_stats_cache', {
  workspaceId: text('workspace_id').primaryKey(),
  payload: text('payload').notNull(),
  indexBuiltAt: integer('index_built_at'),
  computedAt: integer('computed_at').notNull(),
})
export type LinkStatsCacheRow = typeof linkStatsCache.$inferSelect

/**
 * Link events (migration 194, spec 05.23 KNW-370): one row per link add
 * or remove in a workspace, written in the same transaction as the link
 * write (rule 5). Ids only, never link text (rule 6). Local-only: the
 * log is excluded from sync, the public API and published pages
 * (rule 7); account deletion replaces the actor (rule 8).
 */
export const linkEvents = table(
  'link_events',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => pageWorkspaces.id),
    sourceId: text('source_id').notNull(),
    targetId: text('target_id'),
    kind: text('kind').$type<'add' | 'remove'>().notNull(),
    actorId: text('actor_id').notNull(),
    createdAt: integer('created_at').notNull(),
    backfilled: integer('backfilled', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [
    index('link_events_workspace_time_idx').on(t.workspaceId, t.createdAt),
    index('link_events_source_idx').on(t.sourceId),
  ],
)
export type LinkEventRow = typeof linkEvents.$inferSelect
