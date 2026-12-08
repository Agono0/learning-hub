/** Split from schema.ts — // ─── Template builder (spec 49, migration 136) ────────────────────────────── */

import { sqliteTable as table, index, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
// `sql` is the template tag from `drizzle-orm`, not the namespace `drizzle-orm/sqlite-core` exports
// under the same name (see 05-human-systems.ts).
import { sql } from 'drizzle-orm'

// ─── Template builder (spec 49, migration 136) ──────────────────────────────

/** One working template document. Device-local (sync.ts SKIP_TABLES). */
export const templateDrafts = table(
  'template_drafts',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    docJson: text('doc_json').notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    deletedAt: integer('deleted_at'),
  },
  (t) => [index('template_drafts_updated_idx').on(t.deletedAt, t.updatedAt)],
)
export type TemplateDraftRow = typeof templateDrafts.$inferSelect

/** An immutable saved copy of a template at one version. */
export const templateReleases = table(
  'template_releases',
  {
    id: text('id').primaryKey(),
    templateId: text('template_id').notNull(),
    version: text('version').notNull(),
    hash: text('hash').notNull(),
    docJson: text('doc_json').notNull(),
    createdAt: integer('created_at').notNull(),
    /** The level the creator claimed, checked against the diff (VTB-500). */
    releaseLevel: text('release_level').notNull().default('patch'),
    /** The plain change note, part of the manifest so the signature covers it (VTB-520). */
    changeNote: text('change_note').notNull().default(''),
    changesJson: text('changes_json').notNull().default('[]'),
    /** Counts generated from the diff, never typed by the creator (VTB-520 rule 2). */
    summaryJson: text('summary_json'),
    /** published, withdrawn or yanked (VTB-540). */
    status: text('status').notNull().default('published'),
    yankReason: text('yank_reason'),
    /** When the publisher confirmed the rights to the work inside (VTB-540). */
    rightsConfirmedAt: integer('rights_confirmed_at'),
  },
  (t) => [uniqueIndex('template_releases_version_idx').on(t.templateId, t.version)],
)
export type TemplateReleaseRow = typeof templateReleases.$inferSelect

/** One installed copy: creator release and learner values kept apart in one JSON value. */
export const templateInstalls = table('template_installs', {
  id: text('id').primaryKey(),
  templateId: text('template_id').notNull(),
  version: text('version').notNull(),
  installJson: text('install_json').notNull(),
  installedAt: integer('installed_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
  /** Update checking (VTB-521): when the device last looked and how it went. */
  lastCheckedAt: integer('last_checked_at'),
  lastSuccessAt: integer('last_success_at'),
  checkFailureCount: integer('check_failure_count').notNull().default(0),
  staleNotifiedAt: integer('stale_notified_at'),
  /** VTB-520 rule 5: patch and minor apply by themselves when the learner asked for that. */
  autoApplySmall: integer('auto_apply_small', { mode: 'boolean' }).notNull().default(false),
  /** VTB-530 rule 4: a rolled-back copy stays on this version until the learner updates again. */
  pinnedVersion: text('pinned_version'),
})
export type TemplateInstallRow = typeof templateInstalls.$inferSelect

/** What each applied update did. */
export const templateInstallUpdates = table(
  'template_install_updates',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    installId: text('install_id').notNull(),
    fromVersion: text('from_version').notNull(),
    toVersion: text('to_version').notNull(),
    appliedAt: integer('applied_at').notNull(),
    conflictsJson: text('conflicts_json').notNull(),
    /** applied, failed or rolled_back (VTB-511, VTB-530). */
    status: text('status').notNull().default('applied'),
    level: text('level').notNull().default('patch'),
    /** The note the learner was shown, kept with the result (VTB-520 rule 7). */
    note: text('note'),
    rolledBackAt: integer('rolled_back_at'),
  },
  (t) => [index('template_install_updates_install_idx').on(t.installId, t.appliedAt)],
)

/**
 * The installed copy as it was before an update (VTB-530 rule 1). Creator rows and learner rows
 * together, so a rollback restores both; nothing outside the template is in here.
 */
export const templateInstallSnapshots = table(
  'template_install_snapshots',
  {
    id: text('id').primaryKey(),
    installId: text('install_id').notNull(),
    version: text('version').notNull(),
    installJson: text('install_json').notNull(),
    /** pre-update, pre-rollback or manual. */
    reason: text('reason').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('template_install_snapshots_install_idx').on(t.installId, t.createdAt)],
)
export type TemplateInstallSnapshotRow = typeof templateInstallSnapshots.$inferSelect
export type TemplateInstallUpdateRow = typeof templateInstallUpdates.$inferSelect

/**
 * Study days (migration 186, spec 19 file 04). One row per learner-zone study day: planned, done, reviews and
 * what the learner did with the close-out. Syncs by the unique `day` key, last write wins on `updatedAt`.
 */
export const studyDays = table(
  'study_days',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /**
     * Whose study day this is (#787). Null is a row written before the column existed: nothing on it
     * says who wrote it, so it is shown to nobody rather than attributed by guess. Every new row
     * carries the id `worldUserId(principal)` gives, which is `'default'` for the install owner.
     */
    userId: text('user_id'),
    day: text('day').notNull(),
    plannedMinutes: integer('planned_minutes').notNull().default(0),
    doneMinutes: integer('done_minutes').notNull().default(0),
    reviewsDone: integer('reviews_done').notNull().default(0),
    closeStatus: text('close_status'), // 'closed' | 'skipped' | null
    closePrompt: text('close_prompt'),
    closeAnswer: text('close_answer'),
    closedAt: text('closed_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  // One row per person per day, and the unattributed rows keep a key of their own: a unique index
  // over a nullable column does not constrain two NULLs, so each shape needs its own partial index
  // (#787, the same split 783 made for `journal_entries`).
  (t) => [
    uniqueIndex('study_days_day_uq')
      .on(t.day)
      .where(sql`"user_id" IS NULL`),
    uniqueIndex('study_days_owner_uq')
      .on(t.userId, t.day)
      .where(sql`"user_id" IS NOT NULL`),
  ],
)
export type StudyDayRow = typeof studyDays.$inferSelect

/**
 * Design marketplace catalog (migration 205, lane L11b, spec 07 MKT-300 to MKT-303).
 *
 * Listings the learner published on this device or imported as a listing pack. Built-in palettes are not
 * rows: they are code and are merged into the catalog at read time. `doc` is a validated `lhdesign` document
 * and `version` rises by one on every publish whose content changed. Device-local (sync skip list).
 */
export const marketplaceListings = table(
  'marketplace_listings',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    listingId: text('listing_id').notNull(),
    version: integer('version').notNull().default(1),
    /**
     * The publisher's own major for the current version (MKT-903 rule 3). The counter above never
     * carries one, so this is the only thing a major decision can be read from.
     */
    major: integer('major').notNull().default(1),
    /** 'own' (published here) or 'imported' (a listing pack from someone else). */
    source: text('source').$type<'own' | 'imported'>().notNull().default('own'),
    /**
     * The workspace that published this listing, and the only one that may unpublish it (#5751).
     * Null on rows written before the column existed: nothing recorded who published them, so they
     * are the install owner's to withdraw and nobody else's.
     */
    ownerWorkspaceId: text('owner_workspace_id'),
    doc: text('doc', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    publishedAt: text('published_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    /** Unpublished listings stay as rows so an install keeps its origin; they leave the catalog. */
    withdrawnAt: text('withdrawn_at'),
  },
  (t) => [uniqueIndex('marketplace_listings_listing_uq').on(t.listingId)],
)

/** What this device installed from the catalog (MKT-302): origin, version, edit fingerprint, install count. */
export const marketplaceInstalls = table(
  'marketplace_installs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    listingId: text('listing_id').notNull(),
    designId: text('design_id').notNull(),
    version: integer('version').notNull(),
    /** The major this device installed; the queue compares it with the listing's (MKT-903 rule 3). */
    major: integer('major').notNull().default(1),
    fingerprint: text('fingerprint').notNull(),
    /** Total installs of this listing on this device, kept across removals. */
    installs: integer('installs').notNull().default(1),
    /** Set when the learner removed the install; the row stays for the install count. */
    removedAt: text('removed_at'),
    installedAt: text('installed_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('marketplace_installs_listing_uq').on(t.listingId)],
)

/** Up to three prior versions of an installed design for rollback (MKT-302 rule 4). */
export const designVersions = table(
  'design_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    designId: text('design_id').notNull(),
    version: integer('version').notNull(),
    doc: text('doc', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    savedAt: text('saved_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('design_versions_design_version_uq').on(t.designId, t.version)],
)

/**
 * Page designer layouts (migration 207, lane L11b, spec 06.01 DSG-001.4 and DSG-007). One row per saved
 * `LayoutDoc` (a dashboard or a page layout). The document is validated by core before it is written. Syncs by
 * `layout_id`; removal archives (sync has no tombstones). The layout a device shows is a per-device setting.
 */
export const designerLayouts = table(
  'designer_layouts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    layoutId: text('layout_id').notNull(),
    name: text('name').notNull(),
    surface: text('surface').$type<'dashboard' | 'page'>().notNull(),
    doc: text('doc', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    /** Display order in the switcher. */
    position: integer('position').notNull().default(0),
    archivedAt: text('archived_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('designer_layouts_layout_id_uq').on(t.layoutId),
    index('designer_layouts_surface_idx').on(t.surface, t.position),
  ],
)

/**
 * Saved widget presets (spec 06.06 DSG-506, migration 295). Synced by `preset_id`: a preset is the
 * learner's own saved configuration, so it should follow them between devices. Archived rows stay so
 * a multi-device merge cannot resurrect a preset that was removed on purpose.
 */
export const widgetPresets = table(
  'widget_presets',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    presetId: text('preset_id').notNull(),
    name: text('name').notNull(),
    widget: text('widget').notNull(),
    config: text('config', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    /** Display order in the catalog's preset list. */
    position: integer('position').notNull().default(0),
    archivedAt: text('archived_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('widget_presets_preset_id_uq').on(t.presetId),
    index('widget_presets_widget_idx').on(t.widget, t.position),
  ],
)
export type WidgetPresetRow = typeof widgetPresets.$inferSelect

/**
 * Marketplace reports (spec 07.03 MKT-202, migration 296). Synced by `report_id`; one row per
 * (item, reporter key), so one key counts once per item however many times it asks.
 */
export const libraryReports = table(
  'library_reports',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    reportId: text('report_id').notNull(),
    itemId: text('item_id').notNull(),
    reporterKey: text('reporter_key').notNull(),
    reason: text('reason').notNull(),
    note: text('note'),
    /** 1 when the reporter had installed or opened the item before reporting. */
    engaged: integer('engaged').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('library_reports_report_id_uq').on(t.reportId),
    uniqueIndex('library_reports_one_per_key_uq').on(t.itemId, t.reporterKey),
    index('library_reports_item_idx').on(t.itemId, t.createdAt),
  ],
)
export type LibraryReportRow = typeof libraryReports.$inferSelect

/**
 * Marketplace moderation actions (spec 07.03 MKT-202 and MKT-205, migration 297): every review
 * decision and the appeal that followed it, kept for a year for audit.
 */
export const libraryActions = table(
  'library_actions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    actionId: text('action_id').notNull(),
    itemId: text('item_id').notNull(),
    action: text('action').notNull(),
    reason: text('reason'),
    note: text('note'),
    reviewer: text('reviewer').notNull(),
    appealOf: text('appeal_of'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('library_actions_action_id_uq').on(t.actionId),
    index('library_actions_item_idx').on(t.itemId, t.createdAt),
  ],
)
export type LibraryActionRow = typeof libraryActions.$inferSelect

/**
 * The marketplace moderator allowlist (spec 07.03 MKT-202, migration 504).
 *
 * `marketplace.moderate` is an allowlist-only capability (workspace rule 11): no role holds it, so a
 * fresh install starts with nobody able to hide, remove or take anything down. One row here is one
 * person who can, keyed by the session actor id that moderation decisions are recorded against, and
 * deleting the row takes the grant back.
 */
export const marketplaceModerators = table(
  'marketplace_moderators',
  {
    userKey: text('user_key').primaryKey(),
    grantedAt: text('granted_at').notNull(),
    /** Why this person is on the list. Kept for the audit read, never shown in the queue. */
    note: text('note'),
  },
  (t) => [index('marketplace_moderators_granted_idx').on(t.grantedAt)],
)
export type MarketplaceModeratorRow = typeof marketplaceModerators.$inferSelect
