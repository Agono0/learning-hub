/** Split from schema.ts — // ─── The kept cleaned source (SNAP-1, spec 17.09 CNV-008) ─────────────────────────────────── */

import {
  sqliteTable as table,
  index,
  integer,
  primaryKey,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

// ─── The kept cleaned source (SNAP-1, spec 17.09 CNV-008) ───────────────────────────────────

/**
 * The cleaned source a capture keeps, and the day it goes.
 *
 * A degraded capture always keeps its cleaned source, a lossy one keeps it only when the workspace
 * turned the setting on, and the snapshot is capped at 8 MB and expires thirty days after it was
 * kept (`packages/core/src/convert/snapshot.ts` holds those rules). This is a privacy surface, so
 * the row is device-local (sync.ts SKIP_TABLES): the page a person captured is not carried to
 * another device by a sync merge, and a deleted snapshot cannot come back from a peer's copy.
 *
 * `snapshot_expires_at` is stored rather than recomputed, so changing the retention constant later
 * cannot shorten or extend a snapshot that already exists.
 */
export const captureSourceSnapshots = table(
  'capture_source_snapshots',
  {
    /** The capture this cleaned source belongs to: one snapshot per capture. */
    captureId: integer('capture_id').primaryKey(),
    workspaceId: text('workspace_id').notNull().default('local'),
    /** The cleaned HTML, capped by `snapshotCapped`. */
    sourceSnapshot: text('source_snapshot').notNull(),
    /** Its size in bytes, so the screen can say what is stored without reading the document. */
    snapshotBytes: integer('snapshot_bytes').notNull(),
    keptAt: text('kept_at').notNull(),
    /** Exactly thirty days after `keptAt`; the purge deletes at or after this instant. */
    snapshotExpiresAt: text('snapshot_expires_at').notNull(),
  },
  (t) => [index('capture_source_snapshots_expiry_idx').on(t.snapshotExpiresAt)],
)

export type CaptureSourceSnapshotRow = typeof captureSourceSnapshots.$inferSelect

/**
 * The per-workspace opt-in for keeping a cleaned source (SNAP-1). Default off, and the row is the
 * only place the choice lives: the screen, the write path and the conversion all read it here.
 */
export const captureSnapshotSettings = table('capture_snapshot_settings', {
  workspaceId: text('workspace_id').primaryKey(),
  /** Off by default: a lossy conversion keeps nothing until the person says so. */
  keepSource: integer('keep_source', { mode: 'boolean' }).notNull().default(false),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  /** The member who changed it, so the choice has an author. */
  updatedBy: text('updated_by'),
})

export type CaptureSnapshotSettingRow = typeof captureSnapshotSettings.$inferSelect

/**
 * One row per deleted snapshot (SNAP-1): what went, when, and why. The retention job writes
 * `thirty-days` and the person writes `person`, so "did the purge run" and "did they delete it
 * earlier" are both answerable after the bytes are gone.
 */
export const captureSnapshotPurges = table(
  'capture_snapshot_purges',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id').notNull().default('local'),
    captureId: integer('capture_id').notNull(),
    /** How many bytes were deleted, so the audit says what went and not only that something did. */
    snapshotBytes: integer('snapshot_bytes').notNull(),
    purgedAt: text('purged_at').notNull(),
    /** `thirty-days` for the job, `person` for a reader who deleted it earlier. */
    reason: text('reason').notNull(),
    /** A member id, or `system` for the retention job. */
    actor: text('actor').notNull(),
  },
  (t) => [index('capture_snapshot_purges_capture_idx').on(t.captureId)],
)

export type CaptureSnapshotPurgeRow = typeof captureSnapshotPurges.$inferSelect

/**
 * Ink regions (migration 673, spec 18.55 ZNE-001..008): a labelled rectangle on an ink page, in page fractions.
 * Stored with the page it marks (`pageKey` is `ink_pages.page_key`), so the same region means the same place
 * at any page size. `deletedAt` is a tombstone: sync carries the removal and undo restores the same id.
 */
export const inkRegions = table(
  'ink_regions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    pageKey: text('page_key').notNull(),
    regionKey: text('region_key').notNull(),
    label: text('label').notNull(),
    kind: text('kind').notNull().default('text'),
    x: real('x').notNull(),
    y: real('y').notNull(),
    w: real('w').notNull(),
    h: real('h').notNull(),
    /** Recognised or typed text inside the region, searched for the kinds that read their text. */
    text: text('text').notNull().default(''),
    noteIdsJson: text('note_ids_json').notNull().default('[]'),
    authorId: text('author_id').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('ink_regions_key_uq').on(t.pageKey, t.regionKey),
    index('ink_regions_page_idx').on(t.pageKey),
  ],
)
export type InkRegionRow = typeof inkRegions.$inferSelect

/**
 * A shared study plan copied into the viewer's own account (PLN-232 rules 4 and 5, LIB-1).
 *
 * Deliberately has no share id, source plan id or sharer id: a copy belongs to the viewer and
 * cannot be traced back to the link it came from. `blocks` is the titles and per-day targets the
 * viewer was allowed to see, nothing the owner left out.
 */
export const planCopies = table(
  'plan_copies',
  {
    id: text('id').primaryKey(),
    ownerId: text('owner_id').notNull(),
    title: text('title').notNull(),
    courseName: text('course_name'),
    blocks: text('blocks', { mode: 'json' })
      .$type<{ title: string; dailyTarget: number | null }[]>()
      .notNull(),
    examDate: text('exam_date'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('plan_copies_owner_idx').on(t.ownerId)],
)
export type PlanCopyRow = typeof planCopies.$inferSelect

/**
 * A sound or scene pack published to the pack marketplace (AUDIO-1, spec 08 file 35 and 38xx).
 * One row per pack id: the version number readers compare, the state a withdrawal sets and the
 * author the update rules hold fixed. The manifests live in `audio_pack_versions`.
 */
export const audioPackListings = table('audio_pack_listings', {
  packId: text('pack_id').primaryKey(),
  workspaceId: text('workspace_id').notNull().default('local'),
  kind: text('kind').notNull(),
  name: text('name').notNull(),
  author: text('author').notNull(),
  license: text('license').notNull(),
  currentVersion: integer('current_version').notNull(),
  /** `available`, `withdrawn` or `withdrawn_safety` (AMB-3803). */
  state: text('state').notNull().default('available'),
  withdrawnAt: text('withdrawn_at'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})
export type AudioPackListingRow = typeof audioPackListings.$inferSelect

/** Every accepted version of a listing, with the measurements the update rules compare. */
export const audioPackVersions = table(
  'audio_pack_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    packId: text('pack_id').notNull(),
    version: integer('version').notNull(),
    manifest: text('manifest').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    peakDb: real('peak_db').notNull(),
    maxTransientDb: real('max_transient_db').notNull(),
    loopPoints: text('loop_points').notNull().default('{}'),
    /** The one-line change note the details show, or null for a first version (AMB-3802 rule 6). */
    changeNote: text('change_note'),
    publishedAt: text('published_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('audio_pack_versions_key_uq').on(t.packId, t.version)],
)
export type AudioPackVersionRow = typeof audioPackVersions.$inferSelect

/**
 * The newest write of each account-scope setting (SET-2, migration 696). One row per account and
 * setting id: the value as the settings shell encodes it, the device that wrote it and the server
 * clock time it was accepted. Device-scope settings never get a row (the registry keeps them off
 * sync), and the table is server-local (sync.ts SKIP_TABLES) because it is the sync log itself.
 */
export const settingsSyncWrites = table(
  'settings_sync_writes',
  {
    accountId: text('account_id').notNull(),
    key: text('key').notNull(),
    value: text('value').notNull(),
    device: text('device').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.accountId, t.key] }),
    index('settings_sync_writes_at_idx').on(t.accountId, t.at),
  ],
)

export type SettingsSyncWriteRow = typeof settingsSyncWrites.$inferSelect
