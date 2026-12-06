/** Split from schema.ts — // ─── Notes import (bundle 9, spec folder 15.6) ────────────────────────────── */

import {
  sqliteTable as table,
  index,
  integer,
  primaryKey,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { pageWorkspaces, workspacePages } from './24-plans-and-usage-bundle-9-slice-9e-spec-15-2-'
import { tags } from './54-capture-inbox-rules-l6-spec-17-25-rls-001-00'

// ─── Notes import (bundle 9, spec folder 15.6) ──────────────────────────────
//
// Three device-local tables back the import flow:
// - import_jobs stores the dry-run report a user confirms. Nothing is written
//   to the notes tables until a job with a matching input fingerprint is
//   confirmed (IPT-001).
// - import_mappings stores a named, reusable column/property mapping (IPT-003).
// - imported_objects records where every created object came from, which is
//   what makes a repeat import idempotent and a rollback exact (IPT-004).
//
// All three are in sync.ts SKIP_TABLES: they describe files on THIS device and
// a job id from one device means nothing on another.

/** Source kinds an import job can describe. */
export type ImportJobSource = 'markdown' | 'obsidian' | 'csv' | 'archive'

/** Job lifecycle: dry_run -> completed (or failed), and completed -> rolled_back. */
export type ImportJobStatus = 'dry_run' | 'completed' | 'failed' | 'rolled_back'

/**
 * One import job. `report` is the dry-run report exactly as the core builder
 * produced it; `counts` mirrors its headline numbers so a list view does not
 * have to parse the whole report.
 */
export const importJobs = table(
  'import_jobs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    source: text('source').$type<ImportJobSource>().notNull(),
    status: text('status').$type<ImportJobStatus>().notNull().default('dry_run'),
    /** Fingerprint of the exact input the report describes (IPT-001 rule 6). */
    fingerprint: text('fingerprint').notNull(),
    /** File or folder name the user picked, for the job list. */
    fileName: text('file_name'),
    report: text('report', { mode: 'json' }).$type<Record<string, unknown>>(),
    mapping: text('mapping', { mode: 'json' }).$type<Record<string, unknown> | null>(),
    /**
     * The parsed pages/records the dry run described, stored so the confirm
     * step never re-uploads the input and cannot drift from the report. The
     * fingerprint still guards against a different input being confirmed.
     */
    payload: text('payload', { mode: 'json' }).$type<Record<string, unknown> | null>(),
    counts: text('counts', { mode: 'json' }).$type<Record<string, number>>(),
    requestedBy: text('requested_by').notNull().default('local'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    confirmedAt: text('confirmed_at'),
    completedAt: text('completed_at'),
    rolledBackAt: text('rolled_back_at'),
    failedReason: text('failed_reason'),
  },
  (t) => [index('import_jobs_status_idx').on(t.status)],
)

/** A named mapping, reusable for the same source shape (IPT-003 rule 5). */
export const importMappings = table(
  'import_mappings',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    sourceKind: text('source_kind').$type<ImportJobSource>().notNull(),
    /** Lower-cased column names joined by "|", so a changed header is detected. */
    sourceShape: text('source_shape').notNull(),
    mapping: text('mapping', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('import_mappings_name_idx').on(t.name)],
)

/**
 * Provenance for every object an import created. A repeat import matches on
 * (source_kind, source_key) and a rollback deletes exactly the rows a job
 * created, refusing any row edited afterwards (IPT-004 rules 1 and 7).
 */
export const importedObjects = table(
  'imported_objects',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    jobId: integer('job_id').notNull(),
    /** "note" today; a card or database row later uses the same table. */
    objectType: text('object_type').notNull(),
    /** The created row's id in its own table. */
    objectId: integer('object_id').notNull(),
    sourceKind: text('source_kind').notNull(),
    /** Path inside the imported folder, lower-cased. ASCII, never user prose. */
    sourceKey: text('source_key').notNull(),
    importedAt: text('imported_at').notNull(),
  },
  (t) => [
    index('imported_objects_job_idx').on(t.jobId),
    index('imported_objects_source_idx').on(t.sourceKind, t.sourceKey),
  ],
)

/**
 * User-created design systems (bundle 4, token and theme half).
 *
 * One row per `lhdesign` document. The shipped palettes are NOT rows: they live
 * in `@learning-hub/core/design-systems` as generated documents and can never be
 * edited, so a row whose `design_id` collides with a built-in is refused at the
 * repository boundary. The whole document is stored as JSON in `doc` (the source
 * of truth) and the few columns beside it are denormalised for listing and sync
 * keys, so a list screen never parses 200 documents.
 *
 * Archiving, never deleting: a deleted design would come back on the next
 * multi-device merge, because sync has no tombstone for it. `archived_at` hides
 * it everywhere the user looks while keeping the row stable.
 */
export const designs = table(
  'designs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The document's own slug (`lhdesign.id`), stable across devices. */
    designId: text('design_id').notNull(),
    name: text('name').notNull(),
    author: text('author').notNull().default(''),
    license: text('license').notNull().default('all-rights'),
    /** The full `lhdesign` v1 document, validated before it is written. */
    doc: text('doc', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    /** 1 on the one design currently applied; at most one row may hold it. */
    isActive: integer('is_active').notNull().default(0),
    archivedAt: text('archived_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('designs_design_id_idx').on(t.designId),
    index('designs_updated_idx').on(t.updatedAt),
  ],
)

/**
 * Note tag index (notes bundle C). One row per tag on one page: the tag in its normalized form
 * (`project/alpha`), the spelling the author used, how many times it is used on the page and where
 * it came from (`inline` text, the `tags` property, or both). It is derived data: the page body and
 * `properties.tags` stay the truth, and `rebuildPageTags` can recreate every row. Device-local like
 * the page tables it indexes (sync skip list and the outbound cloud strip list).
 */
export const noteTagIndex = table(
  'note_tag_index',
  {
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    workspaceId: text('workspace_id').notNull(),
    tag: text('tag').notNull(),
    label: text('label').notNull(),
    uses: integer('uses').notNull().default(1),
    source: text('source').$type<'inline' | 'property' | 'both'>().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.pageId, t.tag] }),
    index('note_tag_index_workspace_tag_idx').on(t.workspaceId, t.tag),
  ],
)
/** Cross domain synthesis dismissals (spec 05 KNW-207 rule 4): one row per pair per workspace. */
export const synthesisDismissals = table(
  'synthesis_dismissals',
  {
    workspaceId: text('workspace_id').notNull(),
    fromPageId: text('from_page_id').notNull(),
    toPageId: text('to_page_id').notNull(),
    dismissedAt: integer('dismissed_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.fromPageId, t.toPageId] })],
)
/**
 * Declared property types of a workspace (notes bundle C): `status` is text, `rating` is a number.
 * The value itself stays in `workspace_pages.properties`; this only says how the panel edits it and
 * how the search compares it. `name_key` is the case-folded name, so `Status` and `status` are one
 * property. Device-local.
 */
export const notePropertyDefs = table(
  'note_property_defs',
  {
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => pageWorkspaces.id),
    nameKey: text('name_key').notNull(),
    name: text('name').notNull(),
    type: text('type')
      .$type<'text' | 'number' | 'checkbox' | 'date' | 'datetime' | 'list' | 'tags' | 'link'>()
      .notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.nameKey] })],
)
/**
 * Per workspace settings of the note system (notes bundle C): the weekday a week starts on for
 * weekly notes, and when the tag index was last built in full (null until the first full build, so
 * pages that existed before the index get indexed once). Device-local.
 */
export const noteSystemSettings = table('note_system_settings', {
  workspaceId: text('workspace_id')
    .primaryKey()
    .references(() => pageWorkspaces.id),
  weekStart: text('week_start')
    .$type<'monday' | 'sunday' | 'saturday'>()
    .notNull()
    .default('monday'),
  tagsIndexedAt: integer('tags_indexed_at'),
  updatedAt: integer('updated_at').notNull(),
  // The workspace's new page rules (spec 04 PGS-122, migration 161). Null means the core default.
  defaultParentId: text('default_parent_id'),
  titleTemplate: text('title_template'),
  defaultTemplateId: text('default_template_id'),
  autofocusTitle: integer('autofocus_title', { mode: 'boolean' }),
  autoCards: integer('auto_cards', { mode: 'boolean' }),
  // Page history retention (spec 12 HIS-022, migration 307). Null means the core default; 0 days means forever.
  historyRetentionDays: integer('history_retention_days'),
  historyMaxVersions: integer('history_max_versions'),
  // Size cap on one page's history (VRS-007, migration 689). Null means the core default (5 MB).
  historyCapBytes: integer('history_cap_bytes'),
})
