/** Split from schema.ts — // ─── Ambient focus (bundle 5) ─────────────────────────────────────────────── */

import { sqliteTable as table, index, integer, primaryKey, text } from 'drizzle-orm/sqlite-core'
import { pageWorkspaces, workspacePages } from './24-plans-and-usage-bundle-9-slice-9e-spec-15-2-'

// ─── Ambient focus (bundle 5) ───────────────────────────────────────────────

/**
 * Focus session records (AMB-900): the complete, privacy-safe field set
 * (rule 5: no window titles, app names, paths or keystrokes columns).
 * Named `focus_session_records` because the older `focus_sessions` table
 * belongs to the addiction-helper focus lock, a different concept.
 * `localDate` freezes the local calendar date (AMB-902 rule 6); seconds
 * throughout, rounding is display-only (AMB-907 rule 5); `taskLabel`
 * keeps the task title at record time so deleting the task keeps history
 * (rule 7); `correctedAt` marks edits outside the 7-day window (rule 4).
 * Deletes are soft tombstones so the next sync propagates them.
 */
export const focusSessionRecords = table(
  'focus_session_records',
  {
    id: text('id').primaryKey(),
    /**
     * The workspace that owns this record (MIG-002 expand step, #5493). Null is the install's own
     * record, which is the meaning every row written before this column already had.
     *
     * A focus session is one person's study log, and until this column existed the routes that read
     * and delete records had no way to say whose they were, so `session.manage` could only be held
     * by a role allowed to touch everyone's records (`@learning-hub/core/workspace/capabilities`,
     * the note on the `viewer` row). 768 adds the column to an existing database; the repo layer in
     * `repos/sessions.ts` takes the scope as a required argument, so a caller cannot forget it.
     */
    workspaceId: text('workspace_id'),
    startedAt: text('started_at').notNull(),
    endedAt: text('ended_at').notNull(),
    localDate: text('local_date').notNull(),
    plannedMinutes: integer('planned_minutes').notNull(),
    focusedSeconds: integer('focused_seconds').notNull(),
    breaks: integer('breaks').notNull().default(0),
    taskId: text('task_id'),
    taskLabel: text('task_label'),
    courseId: text('course_id'),
    rating: integer('rating'),
    roomId: text('room_id'),
    noteId: text('note_id'),
    correctedAt: text('corrected_at'),
    /** Interruption facts (AMB-2905): null = none recorded. Seconds, no types. */
    interruptionCount: integer('interruption_count'),
    totalAwaySeconds: integer('total_away_seconds'),
    longestAwaySeconds: integer('longest_away_seconds'),
    /** Restored after a close or crash (AMB-2900 rule 7). */
    restored: integer('restored', { mode: 'boolean' }).notNull().default(false),
    /** Automatic pause was off, so interruptions were not tracked (AMB-2906). */
    interruptionsUntracked: integer('interruptions_untracked', { mode: 'boolean' })
      .notNull()
      .default(false),
    /** Break time past the 40 percent cap, in seconds (AMB-2504 rule 4). Null = inside the cap. */
    awaySeconds: integer('away_seconds'),
    /** Scene by name (AMB-4000 rule 5) and the ended-early flag (rule 1). */
    sceneName: text('scene_name'),
    /** Habit the session was started from, by id (spec 08 file 33). */
    habitId: integer('habit_id'),
    endedEarly: integer('ended_early', { mode: 'boolean' }).notNull().default(false),
    /** The planned block the session was started from (F13). No foreign key: blocks are replaced by day. */
    blockId: text('block_id'),
    deletedAt: text('deleted_at'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    index('focus_session_records_workspace_idx').on(t.workspaceId, t.localDate),
    index('focus_session_records_block_idx').on(t.blockId),
    index('focus_session_records_local_date_idx').on(t.localDate),
    index('focus_session_records_scene_idx').on(t.sceneName),
    index('focus_session_records_habit_idx').on(t.habitId),
    index('focus_session_records_task_idx').on(t.taskId),
  ],
)
export type FocusSessionRecordRow = typeof focusSessionRecords.$inferSelect

/**
 * Session notes and reflections (bundle 5 slice 5k, AMB-2600..2603).
 * `sessionId` is null for notes of a discarded session (kept unattached).
 * Deletes are tombstones so the 10 second undo is an update. Plain text
 * only, never analysed (AMB-2606): there is no derived column.
 */
export const focusSessionNotes = table(
  'focus_session_notes',
  {
    id: text('id').primaryKey(),
    /**
     * The workspace that owns this note (MIG-002 expand step, #5493). Null is the install's own
     * note, which is what a row written before this column already meant.
     *
     * A note is written while its session is still running, so it exists before the session record
     * does and cannot take its workspace from there. It carries the writer's write scope instead,
     * and 773 backfilled the notes that already had a session from that session - a fact the row
     * already held - leaving the unattached ones null.
     */
    workspaceId: text('workspace_id'),
    sessionId: text('session_id'),
    kind: text('kind').notNull().default('note'),
    body: text('body').notNull(),
    offsetSeconds: integer('offset_seconds').notNull().default(0),
    inBreak: integer('in_break', { mode: 'boolean' }).notNull().default(false),
    subjectKind: text('subject_kind'),
    subjectId: text('subject_id'),
    subjectLabel: text('subject_label'),
    createdAt: text('created_at').notNull(),
    editedAt: text('edited_at'),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    index('focus_session_notes_session_idx').on(t.sessionId),
    index('focus_session_notes_created_idx').on(t.createdAt),
    // Every scoped read filters on the workspace and orders by the created time, so the pair is the
    // access path rather than the workspace alone.
    index('focus_session_notes_workspace_idx').on(t.workspaceId, t.createdAt),
  ],
)
export type FocusSessionNoteRow = typeof focusSessionNotes.$inferSelect

// Bundle 3b: local-only database collections and typed cell storage.
export const databases = table('databases', {
  id: text('id').primaryKey(),
  workspaceId: text('workspace_id')
    .notNull()
    .references(() => pageWorkspaces.id),
  pageId: text('page_id')
    .notNull()
    .unique()
    .references(() => workspacePages.id),
  defaultViewId: text('default_view_id').notNull(),
  /** `open`, `structure` or `full`; the rules are core/databases/structure-lock (DBS-090). */
  lockLevel: text('lock_level')
    .$type<import('@learning-hub/core/databases/structure-lock').DatabaseLockLevel>()
    .notNull()
    .default('open'),
})
export const databaseProperties = table(
  'db_properties',
  {
    id: text('id').primaryKey(),
    databaseId: text('database_id')
      .notNull()
      .references(() => databases.id),
    name: text('name').notNull(),
    type: text('type').$type<import('@learning-hub/core/databases/types').PropertyType>().notNull(),
    config: text('config', { mode: 'json' })
      .$type<import('@learning-hub/core/databases/types').PropertyConfig>()
      .notNull(),
    position: text('position').notNull(),
    deletedAt: integer('deleted_at'),
  },
  (t) => [index('db_properties_collection_idx').on(t.databaseId, t.position)],
)
export const databaseRows = table(
  'db_rows',
  {
    id: text('id').primaryKey(),
    databaseId: text('database_id')
      .notNull()
      .references(() => databases.id),
    pageId: text('page_id')
      .notNull()
      .unique()
      .references(() => workspacePages.id),
    position: text('position').notNull(),
  },
  (t) => [index('db_rows_collection_idx').on(t.databaseId, t.position)],
)
export const databaseValues = table(
  'db_values',
  {
    rowId: text('row_id')
      .notNull()
      .references(() => databaseRows.id),
    propertyId: text('property_id')
      .notNull()
      .references(() => databaseProperties.id),
    value: text('value', { mode: 'json' })
      .$type<import('@learning-hub/core/databases/types').CellValue>()
      .notNull(),
  },
  (t) => [primaryKey({ columns: [t.rowId, t.propertyId] })],
)
/**
 * Auto-number counters (DBS-191 rule 2): one row per database holding the last number handed out.
 * A number is allocated inside the row-insert transaction, so a failed insert never consumes one and
 * a deleted row keeps its number. A missing row means 0, so no backfill is needed.
 */
export const dbAutoCounters = table('db_auto_counters', {
  databaseId: text('database_id')
    .primaryKey()
    .references(() => databases.id),
  lastValue: integer('last_value').notNull().default(0),
})
export const databaseViews = table(
  'db_views',
  {
    id: text('id').primaryKey(),
    databaseId: text('database_id')
      .notNull()
      .references(() => databases.id),
    name: text('name').notNull(),
    layout: text('layout')
      .$type<import('@learning-hub/core/databases/types').ViewLayout>()
      .notNull(),
    config: text('config', { mode: 'json' })
      .$type<import('@learning-hub/core/databases/types').ViewConfig>()
      .notNull(),
    position: text('position').notNull(),
  },
  (t) => [index('db_views_collection_idx').on(t.databaseId, t.position)],
)
