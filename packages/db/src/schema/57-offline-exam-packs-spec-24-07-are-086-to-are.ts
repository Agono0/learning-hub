/** Split from schema.ts — // ─── Offline exam packs (spec 24/07 ARE-086 to ARE-090) ───────────────────── */

import {
  sqliteTable as table,
  index,
  integer,
  primaryKey,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'
import { decks } from './01-content'
import { courses } from './04-curriculum'
import { workspacePages } from './24-plans-and-usage-bundle-9-slice-9e-spec-15-2-'
import { examAttempts, examProfiles } from './51-exam-system-profiles-spec-24-01-are-001'
import { tags } from './54-capture-inbox-rules-l6-spec-17-25-rls-001-00'
import type {
  ExamPaper,
  ExamProfileConfig,
  OralRetention,
  OralRubric,
  OralRubricMark,
} from '@learning-hub/core/exam-profiles'
import type { ExamPackState } from '@learning-hub/core/exam-packs'
import type {
  ExamPassageFootnote,
  ExamPassageLanguage,
  ExamQuestionLevel,
  ExamQuestionPayload,
  ExamQuestionType,
  ExamTextDirection,
} from '@learning-hub/core/exam-corpus'
import type { ExamQuestionSource } from '@learning-hub/core/exam-attribution'
import type { ExamBlueprintProvenance } from '@learning-hub/core/exam-blueprints'

// ─── Offline exam packs (spec 24/07 ARE-086 to ARE-090) ─────────────────────

/**
 * One downloaded exam pack on this device: the sealed assembly (answer key
 * included; it is the offline grader's input), the profile config it was
 * built under and the download-time facts integrity reporting needs. A pack
 * runs its `profile_version` forever (ARE-090 rule 1). After a pack syncs,
 * its `paper` is emptied: the content deletes locally, the result stays
 * (ARE-088 rule 1).
 */
export const examPacks = table(
  'exam_packs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The workspace the pack was downloaded in, taken from its profile. */
    // Nullable since 816/817: the install's own rows answer null (#8304). A fresh database is
    // built from this file, so the constraint and the default have to be absent here too.
    workspaceId: text('workspace_id'),
    profileId: integer('profile_id')
      .notNull()
      .references(() => examProfiles.id),
    profileVersion: integer('profile_version').notNull(),
    seed: integer('seed').notNull(),
    /** Null after sync: content deletes locally, the result stays (ARE-088 rule 1). */
    paper: text('paper', { mode: 'json' }).$type<ExamPaper | null>(),
    configSnapshot: text('config_snapshot', { mode: 'json' }).$type<ExamProfileConfig>().notNull(),
    downloadedAt: text('downloaded_at').notNull(),
    expiresAt: text('expires_at').notNull(),
    state: text('state').$type<ExamPackState>().notNull().default('downloaded'),
    sizeBytes: integer('size_bytes').notNull().default(0),
    /** Device clock skew recorded at download, server minus device ms (ARE-089 rule 1). */
    clockSkewMs: integer('clock_skew_ms').notNull().default(0),
    startedAt: text('started_at'),
    syncedAt: text('synced_at'),
  },
  (t) => [
    index('exam_packs_profile_idx').on(t.profileId),
    index('exam_packs_state_idx').on(t.state),
    index('exam_packs_workspace_idx').on(t.workspaceId, t.state),
  ],
)

/**
 * Vacation mode (spec 10.48 VAC-001): one row per holiday, with the day every deck comes back.
 * The decks are paused through `decks.paused_until`, so this table records the span only.
 */
export const vacations = table('vacations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: text('workspace_id'),
  startedAt: integer('started_at').notNull(),
  returnDate: text('return_date').notNull(),
  endedAt: integer('ended_at'),
})
/**
 * Practice studio sessions (migration 337, specs 42 and 43). One row per sitting of retrieval practice
 * (free recall, pretest, interference) run under load and scaffolding controls. `owner_id` is the verified
 * principal's actor id, set by the route from the session and never read from a request body. The
 * requested controls are stored as sent; the evaluation is stored on completion. Device-local (sync.ts
 * SKIP_TABLES): a sitting belongs to the device it was done on.
 */
export const practiceStudioSessions = table(
  'practice_studio_sessions',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id'),
    ownerId: text('owner_id').notNull(),
    studio: text('studio').$type<'free-recall' | 'pretest' | 'interference'>().notNull(),
    topic: text('topic').notNull(),
    controlsJson: text('controls_json').notNull(),
    status: text('status').$type<'active' | 'completed'>().notNull().default('active'),
    startedAt: text('started_at').notNull(),
    completedAt: text('completed_at'),
    evaluationJson: text('evaluation_json'),
  },
  (t) => [
    index('practice_studio_sessions_owner_started_idx').on(t.ownerId, t.startedAt),
    index('practice_studio_sessions_owner_studio_idx').on(t.ownerId, t.studio),
  ],
)
export type PracticeStudioSessionRow = typeof practiceStudioSessions.$inferSelect

/**
 * Practice studio attempts (migration 338). Append-only: one row per answered item, numbered in order inside
 * its session. There is no update and no delete in the repository, the same rule as `revlog`.
 */
export const practiceStudioAttempts = table(
  'practice_studio_attempts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    sessionId: text('session_id')
      .notNull()
      .references(() => practiceStudioSessions.id, { onDelete: 'cascade' }),
    ownerId: text('owner_id').notNull(),
    seq: integer('seq').notNull(),
    itemKey: text('item_key').notNull(),
    score: real('score').notNull(),
    hintsUsed: integer('hints_used').notNull().default(0),
    latencyMs: integer('latency_ms').notNull(),
    confidence: real('confidence'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('practice_studio_attempts_session_seq_uq').on(t.sessionId, t.seq)],
)
export type PracticeStudioAttemptRow = typeof practiceStudioAttempts.$inferSelect

/**
 * Bookmarks (spec 04.02 PGS-051, migration 197): a bookmark stores a REF
 * (page id or URL today; the tag kind is one line away once the tag registry
 * lands), never a path, so a rename or move does not break it (rule 1).
 * Groups are named per user. `sortKey` is a fractional key so a drag reorder
 * writes one row and syncs as-is (rule 3). Both tables sync (integrator's
 * ruling): text ids, tombstones, `updatedAt` last-write-wins, partial unique
 * natural keys over live rows (bookmarks: workspace+user+kind+target; groups:
 * workspace+user+name) — see the migration for the drop-then-create-partial
 * pattern.
 */
export const bookmarkGroups = table(
  'bookmark_groups',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    userId: text('user_id').notNull(),
    name: text('name').notNull(),
    sortKey: text('sort_key').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('bookmark_groups_natural_uq')
      .on(t.workspaceId, t.userId, t.name)
      .where(sql`"deleted_at" IS NULL`),
  ],
)
export type BookmarkGroupRow = typeof bookmarkGroups.$inferSelect

export const bookmarks = table(
  'bookmarks',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    userId: text('user_id').notNull(),
    /** page | url — unknown kinds are refused at write with a 400. */
    kind: text('kind').notNull(),
    /** The ref: a page id or an https URL. Never a path. */
    target: text('target').notNull(),
    /** Display title; URL bookmarks store a snapshot (rule 4). */
    title: text('title').notNull(),
    groupId: text('group_id'),
    sortKey: text('sort_key').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('bookmarks_natural_uq')
      .on(t.workspaceId, t.userId, t.kind, t.target)
      .where(sql`"deleted_at" IS NULL`),
    index('bookmarks_group_idx').on(t.groupId),
  ],
)
export type BookmarkRow = typeof bookmarks.$inferSelect

/**
 * Study sessions (migration 325, PLN-132). One row per sitting. `blockId` is the planner block it
 * started from (no foreign key, blocks live in another lane), null for a queue or unlinked start.
 * `minutes` is tracked work time only, breaks never count. `corrected` marks a time correction.
 * Soft delete through `deletedAt` so the audit rows stay readable. Device-local (sync.ts SKIP_TABLES).
 */
export const studySessions = table(
  'study_sessions',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id'),
    blockId: text('block_id'),
    courseId: integer('course_id'),
    deckId: integer('deck_id'),
    startedAt: text('started_at').notNull(),
    endedAt: text('ended_at'),
    plannedMinutes: integer('planned_minutes').notNull().default(0),
    /**
     * The break length this sitting was run at, in minutes: a fact about the session, written once at
     * start. NULL means no break was offered (the block was too short) or the row predates the column,
     * which cannot be told apart and is never filled in from today's setting.
     */
    breakMinutes: integer('break_minutes'),
    minutes: integer('minutes').notNull().default(0),
    cardsDone: integer('cards_done').notNull().default(0),
    intervalCount: integer('interval_count').notNull().default(0),
    corrected: integer('corrected', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    index('study_sessions_started_idx').on(t.startedAt),
    index('study_sessions_block_idx').on(t.blockId),
  ],
)
export type StudySessionRow = typeof studySessions.$inferSelect

/** Audit row for a study time correction (migration 326, PLN-133). Append-only. Device-local. */
export const studySessionEdits = table(
  'study_session_edits',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    sessionId: text('session_id').notNull(),
    beforeJson: text('before_json').notNull(),
    afterJson: text('after_json').notNull(),
    reason: text('reason').notNull(),
    note: text('note').notNull().default(''),
    at: text('at').notNull(),
  },
  (t) => [index('study_session_edits_session_idx').on(t.sessionId)],
)
export type StudySessionEditRow = typeof studySessionEdits.$inferSelect

/**
 * Course import runs (migration 349, spec 20.6 LMS-070): one row per confirmed bundle import.
 * It records which manifest was read, which course it became, how many units and lessons were
 * created, how many files the manifest did not name, the bundle's size and who confirmed it. The
 * row is written in the same transaction as the import, so a failed import leaves neither a course
 * nor a run record. Imported lessons are drafts: nothing here publishes a course.
 */
export const courseImports = table(
  'course_imports',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    manifestName: text('manifest_name').notNull(),
    /** The course row this import created or updated; null only if the course was removed later. */
    courseId: integer('course_id'),
    courseSlug: text('course_slug').notNull(),
    unitCount: integer('unit_count').notNull(),
    lessonCount: integer('lesson_count').notNull(),
    /** Files the bundle carried that the manifest did not name (LMS-070 rule 4). */
    skippedCount: integer('skipped_count').notNull().default(0),
    /** UTF-8 bytes of the whole bundle, the figure the 20 MB cap is checked against. */
    byteSize: integer('byte_size').notNull().default(0),
    /** The verified principal that confirmed the import; null on rows written before L5. */
    authorId: text('author_id'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('course_imports_created_idx').on(t.createdAt)],
)
export type CourseImportRow = typeof courseImports.$inferSelect

/**
 * Planned study blocks (migration 350, spec 19.2 PLN-110 and 19.24 PLN-323): one row per dated
 * study block the planner placed, so a plan is a week of real blocks rather than a weekly average.
 * Times are minutes from local midnight on `date` (the learner's own day key), which keeps a block
 * on the wall clock it was placed at across a DST change. `start_minute` is unique within a day, so
 * two blocks can never overlap; replacing a week is a delete-then-insert in one transaction.
 */
export const plannedBlocks = table(
  'planned_blocks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    /** Local day key, YYYY-MM-DD, in the learner's calendar zone. */
    date: text('date').notNull(),
    /**
     * The zone that produced `date` (spec 19, PLN-275). Recorded so a block is self-describing:
     * two devices that disagree about the day can be told apart without guessing.
     */
    planningZone: text('planning_zone'),
    /** The device's own offset when the block was made, in minutes east of UTC. Diagnostic only. */
    deviceOffsetMinutes: integer('device_offset_minutes'),
    startMinute: integer('start_minute').notNull(),
    endMinute: integer('end_minute').notNull(),
    minutes: integer('minutes').notNull(),
    /** Course the block serves; null for review or catch-all blocks. */
    courseId: integer('course_id'),
    /** Exam the block is planned toward, when the plan was built for one. */
    examId: integer('exam_id'),
    label: text('label').notNull(),
    /** Who placed it: 'study-plan' (the weekly template), 'exam-prep' (a plan accepted for an exam) or 'import'. */
    source: text('source').notNull().default('study-plan'),
    /**
     * The day the template put this block on, when a person moved it to another day. Null for a block
     * nobody moved. A rebuild replaces a range from the template, so without this a move was undone by
     * the next rebuild; `replacePlannedBlocks` keeps a row that carries it and fills the day around it.
     */
    movedFromDate: text('moved_from_date'),
    /** The start minute the template placed it at, with `movedFromDate`. A rebuild skips that slot. */
    movedFromStartMinute: integer('moved_from_start_minute'),
    /** When the move happened. Set with `movedFromDate` and never cleared by a rebuild. */
    movedAt: text('moved_at'),
    /**
     * The UID the event carried in the file this block was imported from (spec 19.8 PLN-171), or null
     * for a block the app placed. Unique when set, so importing the same file twice finds the block it
     * made last time instead of adding a second one.
     */
    sourceUid: text('source_uid'),
    /** How the block went (F13): null reads as planned; 'in-progress', 'done' and the like are set by write-back. */
    status: text('status'),
    /** Seconds banked on the block by a session that ended early. Null = none. */
    partialSeconds: integer('partial_seconds'),
    /** Seconds actually focused on the block. Null = none. */
    actualSeconds: integer('actual_seconds'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    /**
     * The seat whose focus time this is (#8209). NULL is the install's own seat, not a missing value.
     *
     * A NULL means "written before 807, so the row cannot say whose it is": on a one-seat install that
     * is the owner's, on a multi-seat install it is whoever planned it, which the row does not record.
     * Nothing reads a NULL as a wildcard; it is the install's own week and no member's.
     */
    learnerId: text('learner_id'),
  },
  (t) => [
    // One block per slot and one block per imported UID, per seat. Two indexes per rule rather than
    // one over all three columns, because SQLite treats every NULL as distinct - the split 780, 782,
    // 783, 787, 804, 805 and 806 use.
    uniqueIndex('planned_blocks_date_start_idx')
      .on(t.date, t.startMinute)
      .where(sql`"learner_id" IS NULL AND "workspace_id" IS NULL`),
    uniqueIndex('planned_blocks_learner_date_start_uq')
      .on(t.workspaceId, t.learnerId, t.date, t.startMinute)
      .where(sql`"learner_id" IS NOT NULL`),
    uniqueIndex('planned_blocks_source_uid_idx')
      .on(t.sourceUid)
      .where(sql`"learner_id" IS NULL AND "workspace_id" IS NULL`),
    uniqueIndex('planned_blocks_learner_source_uid_uq')
      .on(t.workspaceId, t.learnerId, t.sourceUid)
      .where(sql`"learner_id" IS NOT NULL`),
  ],
)
export type PlannedBlockRow = typeof plannedBlocks.$inferSelect

/**
 * Accepted exam plans (migration 351, spec 19.24 PLN-321): one row per exam whose review plan the
 * learner accepted. It is what makes a second accept refusable with the first acceptance's date
 * instead of doubling the week. The blocks themselves live in `planned_blocks` with
 * `source = 'exam-prep'`; this row records only the decision. One row per exam per seat (806): the
 * exam is shared with a workspace, the act of accepting it is one person's.
 */
export const examPlanAccepts = table(
  'exam_plan_accepts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    examId: integer('exam_id').notNull(),
    examTitle: text('exam_title').notNull(),
    acceptedAt: text('accepted_at').notNull(),
    blockCount: integer('block_count').notNull(),
    totalMinutes: integer('total_minutes').notNull(),
    plannedReviews: integer('planned_reviews').notNull(),
    /**
     * The seat that accepted (#8212). NULL is the install's own seat, not a missing value: it is the
     * row every install already has and the only row a one-seat install writes.
     *
     * A NULL means "written before 806, so the row cannot say who accepted": on a one-seat install
     * that is the owner's, on a multi-seat install it is whoever accepted first, which the row does
     * not record. It is never read as a wildcard, and it does not refuse a member's own accept.
     */
    learnerId: text('learner_id'),
  },
  (t) => [
    // One acceptance per exam per seat; two shapes, two indexes, because SQLite treats every NULL as
    // distinct - the split 780, 782, 783, 787, 804 and 805 use.
    uniqueIndex('exam_plan_accepts_exam_uq').on(t.examId).where(sql`"learner_id" IS NULL`),
    uniqueIndex('exam_plan_accepts_learner_uq')
      .on(t.examId, t.learnerId)
      .where(sql`"learner_id" IS NOT NULL`),
  ],
)
export type ExamPlanAcceptRow = typeof examPlanAccepts.$inferSelect

/**
 * Saved exam plans (migration 352, spec 19.24 PLN-325): the plan a learner comes back to, with the
 * date it was computed and the assumptions it used. One row per exam per seat (805), replaced on
 * recompute, so a saved plan is never duplicated and one member's regenerate cannot replace another's. Acceptance lives in `exam_plan_accepts`; the blocks live in
 * `planned_blocks` with `source = 'exam-prep'`.
 */
export const savedExamPlans = table(
  'saved_exam_plans',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    examId: integer('exam_id').notNull(),
    /** When the plan was computed; the date every stale mark is stated against. */
    computedAt: text('computed_at').notNull(),
    /** The plan options and its figures, as JSON: what the saved plan was computed from. */
    assumptionsJson: text('assumptions_json').notNull(),
    /** Set when this saved plan's blocks were accepted (PLN-321). */
    acceptedAt: text('accepted_at'),
    /**
     * The seat whose computed answer this is (#8213). NULL is the install's own seat, not a missing
     * value: it is the row every install already has and the only row a one-seat install writes.
     */
    learnerId: text('learner_id'),
  },
  (t) => [
    // Two shapes, two indexes: SQLite treats every NULL as distinct, so an index over the pair would
    // stop constraining the install's own rows - the split 780, 782, 783, 787 and 804 use.
    uniqueIndex('saved_exam_plans_exam_uq').on(t.examId).where(sql`"learner_id" IS NULL`),
    uniqueIndex('saved_exam_plans_learner_uq')
      .on(t.examId, t.learnerId)
      .where(sql`"learner_id" IS NOT NULL`),
  ],
)
export type SavedExamPlanRow = typeof savedExamPlans.$inferSelect

/**
 * Voice tutor practice sessions (migration 333, spec 46.05 MTC-504). Deliberately NOT a review: no grade,
 * no revlog reference and no FSRS columns, so nothing here can move a card's memory state. `cardId` is
 * nullable and has no foreign key: the tutor runs on a typed topic too, and deleting a card must not delete
 * the record of having practised it. Not lane L9's `tutor_sessions` (migration 143), which is a booking.
 */
export const tutorPracticeSessions = table(
  'tutor_practice_sessions',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id'),
    ownerId: text('owner_id').notNull(),
    cardId: integer('card_id'),
    topicKey: text('topic_key').notNull(),
    topic: text('topic').notNull(),
    finalRung: integer('final_rung').notNull(),
    revealedAnswer: integer('revealed_answer', { mode: 'boolean' }).notNull().default(false),
    attemptCount: integer('attempt_count').notNull().default(0),
    turnCount: integer('turn_count').notNull().default(0),
    startedAt: text('started_at').notNull(),
    lastTurnAt: text('last_turn_at').notNull(),
    completedAt: text('completed_at'),
  },
  (t) => [
    index('tutor_practice_sessions_owner_card_idx').on(t.ownerId, t.cardId, t.lastTurnAt),
    index('tutor_practice_sessions_owner_topic_idx').on(t.ownerId, t.topicKey, t.lastTurnAt),
  ],
)

export type TutorPracticeSessionRow = typeof tutorPracticeSessions.$inferSelect

// ==== lane A17 / spec 24 corpus additions (append-only region) ==================
// Kept at the tail on purpose: additive only, so a forward merge of main never
// conflicts with another lane's schema work.
/**
 * An authored exam question (spec 24/09 ARE-128, 24/20 ARE-211). It belongs to
 * one profile and lives independently of any card deck, so an exam can be sat
 * without cards behind it. `stableId` is the question's identity for its whole
 * life, which is what statistics aggregate over; `revision` is the newest row
 * in `exam_question_revisions`, so a past attempt can always read the wording
 * and the key it was actually sat under.
 */
export const examQuestions = table(
  'exam_questions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    profileId: integer('profile_id')
      .notNull()
      .references(() => examProfiles.id, { onDelete: 'cascade' }),
    /** Stable across every revision and never reused (ARE-211 rule 4). */
    stableId: text('stable_id').notNull(),
    type: text('type').$type<ExamQuestionType>().notNull(),
    level: text('level').$type<ExamQuestionLevel>().notNull(),
    prompt: text('prompt').notNull(),
    promptDirection: text('prompt_direction').$type<ExamTextDirection>().notNull().default('auto'),
    payload: text('payload', { mode: 'json' }).$type<ExamQuestionPayload>().notNull(),
    /** The passage this question reads from, by stable id (ARE-129). */
    passageStableId: text('passage_stable_id'),
    /** Where it came from (ARE-186); `unknown` on rows written before this. */
    provenanceSource: text('provenance_source')
      .$type<ExamQuestionSource>()
      .notNull()
      .default('unknown'),
    provenanceRef: text('provenance_ref'),
    licenseNote: text('license_note').notNull().default(''),
    /** Shown only after grading (ARE-128 rule 1). */
    explanation: text('explanation').notNull().default(''),
    /** Newest revision; matches the last row written for this question. */
    revision: integer('revision').notNull().default(1),
    /** Retired questions keep their history and are left out of new versions. */
    retiredAt: text('retired_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('exam_questions_profile_stable_uq').on(t.profileId, t.stableId),
    index('exam_questions_profile_idx').on(t.profileId),
  ],
)
export type ExamQuestionRow = typeof examQuestions.$inferSelect

/**
 * Append-only revision history of one authored question (ARE-211). Editing
 * writes the next revision and never rewrites an older one, and `keyChange`
 * marks the revisions that changed the answer key rather than the wording, so
 * statistics never silently mix two different questions.
 */
export const examQuestionRevisions = table(
  'exam_question_revisions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    questionId: integer('question_id')
      .notNull()
      .references(() => examQuestions.id, { onDelete: 'cascade' }),
    revision: integer('revision').notNull(),
    prompt: text('prompt').notNull(),
    promptDirection: text('prompt_direction').$type<ExamTextDirection>().notNull().default('auto'),
    payload: text('payload', { mode: 'json' }).$type<ExamQuestionPayload>().notNull(),
    explanation: text('explanation').notNull().default(''),
    /** FNV-1a of the canonical answer key, so a key change is detectable. */
    keyHash: text('key_hash').notNull(),
    keyChange: integer('key_change', { mode: 'boolean' }).notNull().default(false),
    /** One line from the author; empty is allowed (ARE-210 rule 2). */
    changelog: text('changelog').notNull().default(''),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('exam_question_revisions_q_rev_uq').on(t.questionId, t.revision)],
)
export type ExamQuestionRevisionRow = typeof examQuestionRevisions.$inferSelect
/**
 * An authored exam passage (spec 24/09 ARE-129): the text a set of questions
 * reads from, with its declared language and direction and its glossary
 * footnotes. A passage a running exam reads from is locked for edits until the
 * attempt closes (rule 4), so publishing freezes the passages into the version
 * beside the questions that point at them.
 */
export const examPassages = table(
  'exam_passages',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    profileId: integer('profile_id')
      .notNull()
      .references(() => examProfiles.id, { onDelete: 'cascade' }),
    /** Stable across every edit and never reused, like a question's (ARE-211). */
    stableId: text('stable_id').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    language: text('language').$type<ExamPassageLanguage>().notNull(),
    /** Declared, not derived: `auto` follows the language (LAN-003). */
    direction: text('direction').$type<ExamTextDirection>().notNull().default('auto'),
    /** Glossary footnotes, each anchored to a span of the body (rule 2). */
    footnotes: text('footnotes', { mode: 'json' })
      .$type<readonly ExamPassageFootnote[]>()
      .notNull()
      .default([]),
    /** Words in the body, counted with Arabic marks stripped (rule 3). */
    wordCount: integer('word_count').notNull().default(0),
    /** Reading speed for the estimate; null falls back to the profile's. */
    wordsPerMinute: integer('words_per_minute'),
    retiredAt: text('retired_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('exam_passages_profile_stable_uq').on(t.profileId, t.stableId),
    index('exam_passages_profile_idx').on(t.profileId),
  ],
)
export type ExamPassageRow = typeof examPassages.$inferSelect

/**
 * A reusable exam blueprint (spec 24/22 ARE-222): the structure of an exam
 * without its questions, stored as the same config the simulator assembles
 * from so applying one can never produce a format the assembly does not
 * understand. `provenance` records where it was saved from (ARE-186) and
 * `authorCredit` is the line shown when it is shared (ARE-195).
 */
export const examBlueprints = table(
  'exam_blueprints',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    nameEn: text('name_en').notNull(),
    nameAr: text('name_ar').notNull(),
    /** Sections, timing and scoring exactly as the profile config holds them. */
    config: text('config', { mode: 'json' }).$type<ExamProfileConfig>().notNull(),
    provenance: text('provenance', { mode: 'json' }).$type<ExamBlueprintProvenance | null>(),
    authorCredit: text('author_credit').notNull().default(''),
    /** The workspace the template belongs to (migration 623); `local` for rows from before it. */
    // Nullable since 816/817: the install's own rows answer null (#8304). A fresh database is
    // built from this file, so the constraint and the default have to be absent here too.
    workspaceId: text('workspace_id'),
    retiredAt: text('retired_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('exam_blueprints_name_idx').on(t.nameEn),
    index('exam_blueprints_workspace_idx').on(t.workspaceId, t.retiredAt),
  ],
)
export type ExamBlueprintRow = typeof examBlueprints.$inferSelect

// ==== end lane A17 / spec 24 corpus additions ==================================

/**
 * Platform intake diagnostics log (migration 409, spec 25). One row per link, share or import event set
 * aside. Reason codes and counts only, never content. Device-local: on the sync skip list.
 */
export const platformIntakeLog = table(
  'platform_intake_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    /** The principal the row belongs to (migration 750). Null only on rows older than the column. */
    ownerId: text('owner_id'),
    at: text('at').notNull(),
    kind: text('kind').notNull(),
    outcome: text('outcome').notNull(),
    reason: text('reason').notNull(),
    platform: text('platform').notNull().default('web'),
    count: integer('count').notNull().default(1),
  },
  (t) => [index('platform_intake_log_at_idx').on(t.at)],
)
export type PlatformIntakeLogRow = typeof platformIntakeLog.$inferSelect

/**
 * Import batch manifests (migration 410, spec 25). The manifest JSON is owned by
 * `@learning-hub/core/platform-intake`. Device-local: on the sync skip list.
 */
export const importManifests = table('import_manifests', {
  workspaceId: text('workspace_id'),
  batchId: text('batch_id').primaryKey(),
  /** The principal the batch belongs to (migration 750). Null only on rows older than the column. */
  ownerId: text('owner_id'),
  manifest: text('manifest').notNull(),
  startedAt: text('started_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  finishedAt: text('finished_at'),
})
export type ImportManifestRow = typeof importManifests.$inferSelect

/**
 * Public sites (migration 397, spec 14.4 SIT-001). One row per published page tree: the root
 * page, the access mode, the head settings and the public address. `public_id` is null while the
 * site is a draft or after it is unpublished, so an address that is gone stops resolving instead
 * of answering a stale copy (SIT-005 rule 1).
 */
export const sites = table(
  'sites',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    rootPageId: text('root_page_id').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    /** view, play or edit (SIT-002). One mode for the whole site. */
    mode: text('mode').$type<'view' | 'play' | 'edit'>().notNull().default('view'),
    /** Search engines are told no by default (SIT-006 rule 1). */
    indexable: integer('indexable', { mode: 'boolean' }).notNull().default(false),
    /** Review markers on the pages, which is what makes a site a wiki (SIT-008). */
    wiki: integer('wiki', { mode: 'boolean' }).notNull().default(false),
    theme: text('theme', { mode: 'json' }).$type<Record<string, unknown> | null>(),
    /** Third-party origins the owner opted into, as JSON string[] (SIT-004 rule 5, migration 398). */
    embedDomains: text('embed_domains', { mode: 'json' }).$type<string[] | null>(),
    /** MSL-001 (spec 14.121): the languages this site publishes in, primary
     * first. Empty means the owner never declared any, and the site reads as
     * its single theme language. */
    languages: text('languages', { mode: 'json' }).$type<string[]>().notNull().default([]),
    /** The language served when a page exists in no other one: the honest
     * fallback, never a redirect. */
    primaryLanguage: text('primary_language').notNull().default(''),
    publicId: text('public_id'),
    publishedAt: integer('published_at'),
    unpublishedAt: integer('unpublished_at'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    deletedAt: integer('deleted_at'),
  },
  (t) => [
    // A public id is unique while it exists; SQLite allows many NULLs, so drafts coexist.
    uniqueIndex('sites_public_id_uq').on(t.publicId),
    index('sites_workspace_idx').on(t.workspaceId, t.deletedAt),
  ],
)
export type SiteRow = typeof sites.$inferSelect

/**
 * The include list (SIT-001): one row per published page, in tree order. `position` is the order
 * the page holds inside the site, so navigation never depends on the order pages were ticked.
 * Review columns carry the wiki marker (SIT-008).
 */
export const sitePages = table(
  'site_pages',
  {
    workspaceId: text('workspace_id'),
    siteId: text('site_id')
      .notNull()
      .references(() => sites.id),
    pageId: text('page_id').notNull(),
    position: integer('position').notNull(),
    includeChildren: integer('include_children', { mode: 'boolean' }).notNull().default(false),
    reviewState: text('review_state')
      .$type<'unverified' | 'verified' | 'needs_review'>()
      .notNull()
      .default('unverified'),
    verifiedAt: integer('verified_at'),
    verifiedBy: text('verified_by'),
    reviewIntervalDays: integer('review_interval_days').notNull().default(180),
    /** MSL-001 (spec 14.121): the page's one language. Empty until the owner
     * declares the site's languages; a bilingual page is two pages linked as
     * counterparts, never one half-and-half page. */
    language: text('language').notNull().default(''),
    /** The page in another language that answers the same question. */
    counterpartPageId: text('counterpart_page_id'),
    /** MSL-002: a photo page or a map needs no translation, so it leaves the
     * owner's gap list instead of nagging there forever. */
    noTranslationNeeded: integer('no_translation_needed', { mode: 'boolean' })
      .notNull()
      .default(false),
  },
  (t) => [
    index('site_pages_language_idx').on(t.siteId, t.language),
    primaryKey({ columns: [t.siteId, t.pageId] }),
  ],
)
export type SitePageRow = typeof sitePages.$inferSelect

/** Named accounts that may edit a site (SIT-002 rule 6: a link is never edit access). */
export const siteEditors = table(
  'site_editors',
  {
    workspaceId: text('workspace_id'),
    siteId: text('site_id')
      .notNull()
      .references(() => sites.id),
    principalId: text('principal_id').notNull(),
    addedAt: integer('added_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.siteId, t.principalId] })],
)
export type SiteEditorRow = typeof siteEditors.$inferSelect

/**
 * Manual collections (spec 05.39 KNW-520/521/522, migration 198): a named,
 * ordered, hand-picked list of notes, separate from saved queries and tags.
 * `nameKey` is the case-folded name the uniqueness check uses, so "Reading"
 * and "reading" are the same list (rule 1) while `name` keeps the user's
 * characters. `position` is a fractional key, so a drag reorder writes one row
 * and syncs as-is. Deleting a collection never touches a note (rule 6).
 * All three tables sync: text ids, tombstones, `updatedAt` last-write-wins,
 * partial unique natural keys over live rows — see migration 198.
 */
export const collections = table(
  'collections',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    ownerId: text('owner_id').notNull(),
    name: text('name').notNull(),
    /** Case-folded name: the uniqueness key, never shown. */
    nameKey: text('name_key').notNull(),
    icon: text('icon'),
    /** Up to 300 characters (rule 7). */
    description: text('description'),
    position: text('position').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('collections_natural_uq')
      .on(t.workspaceId, t.ownerId, t.nameKey)
      .where(sql`"deleted_at" IS NULL`),
  ],
)
export type CollectionRow = typeof collections.$inferSelect

/**
 * One note's place in one collection (migration 198). `noteId` is a page id,
 * never a path, so a rename or move does not break the list. A note appears at
 * most once per list (rule 5) and in as many lists as it likes (rule 4).
 */
export const collectionItems = table(
  'collection_items',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id'),
    collectionId: text('collection_id').notNull(),
    noteId: text('note_id').notNull(),
    position: text('position').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('collection_items_natural_uq')
      .on(t.collectionId, t.noteId)
      .where(sql`"deleted_at" IS NULL`),
    index('collection_items_note_idx').on(t.noteId),
  ],
)
export type CollectionItemRow = typeof collectionItems.$inferSelect

/**
 * A role on a collection LIST (migration 198, KNW-522): `view` or `edit` the
 * list only. Neither grants access to the notes in it (rule 1), so a viewer
 * sees the items they can already read and a count of the rest.
 */
export const collectionShares = table(
  'collection_shares',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id'),
    collectionId: text('collection_id').notNull(),
    /** user | link */
    principalKind: text('principal_kind').notNull(),
    principalId: text('principal_id').notNull(),
    /** view | edit — a list role, never note access. */
    role: text('role').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('collection_shares_natural_uq')
      .on(t.collectionId, t.principalKind, t.principalId)
      .where(sql`"deleted_at" IS NULL`),
    index('collection_shares_collection_idx').on(t.collectionId),
  ],
)
export type CollectionShareRow = typeof collectionShares.$inferSelect

/**
 * The owner-ordered public menu (NAV-001): per site and per language, so an Arabic menu orders
 * itself independently. An item points at a page, an external URL or a group and nothing else;
 * depth is capped at two in core, and `position` is stored rather than inferred.
 */
export const siteNavItems = table(
  'site_nav_items',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id'),
    siteId: text('site_id')
      .notNull()
      .references(() => sites.id),
    parentId: text('parent_id'),
    kind: text('kind').$type<'page' | 'external' | 'group'>().notNull(),
    /** Page id, URL, or null for a group. */
    target: text('target'),
    label: text('label').notNull(),
    position: integer('position').notNull(),
    language: text('language').notNull().default('en'),
  },
  (t) => [index('site_nav_items_site_idx').on(t.siteId, t.language, t.position)],
)
export type SiteNavItemRow = typeof siteNavItems.$inferSelect

/** One row per old path (NAV-003): a second rename retargets the row, so a chain stays one hop. */
export const siteRedirects = table(
  'site_redirects',
  {
    workspaceId: text('workspace_id'),
    siteId: text('site_id')
      .notNull()
      .references(() => sites.id),
    fromPath: text('from_path').notNull(),
    toPath: text('to_path').notNull(),
    createdAt: integer('created_at').notNull(),
    reason: text('reason').notNull().default('rename'),
  },
  (t) => [primaryKey({ columns: [t.siteId, t.fromPath] })],
)
export type SiteRedirectRow = typeof siteRedirects.$inferSelect

/** The published-page search index (NAV-002), rebuilt at publish from published pages only. */
export const siteSearchDocs = table(
  'site_search_docs',
  {
    workspaceId: text('workspace_id'),
    siteId: text('site_id')
      .notNull()
      .references(() => sites.id),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    /** Null when the page is open; a rule id when the page is behind one. */
    accessRule: text('access_rule'),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.siteId, t.slug] })],
)
export type SiteSearchDocRow = typeof siteSearchDocs.$inferSelect

/** The owner-written text a missing path shows (NAV-004), one row per site. */
export const siteNotFoundPages = table('site_not_found_pages', {
  workspaceId: text('workspace_id'),
  siteId: text('site_id')
    .primaryKey()
    .references(() => sites.id),
  body: text('body').notNull(),
  updatedAt: integer('updated_at').notNull(),
})
export type SiteNotFoundPageRow = typeof siteNotFoundPages.$inferSelect

/**
 * Subscribable calendar feed addresses (spec 10.54, token signed). Only the address's sha256 is
 * stored: the address is shown once when it is made, and rotating replaces it. A revoked row stays
 * so the owner's list keeps its history. Device-local, like the other per-install settings.
 */
export const calendarFeedTokens = table(
  'calendar_feed_tokens',
  {
    id: text('id').primaryKey(),
    tokenHash: text('token_hash').notNull(),
    label: text('label').notNull(),
    /** Which parts of the calendar the address may read: exams, plan, due. */
    scopes: text('scopes', { mode: 'json' }).$type<string[]>().notNull().default(['exams']),
    createdAt: integer('created_at').notNull(),
    lastUsedAt: integer('last_used_at'),
    revokedAt: integer('revoked_at'),
    rotatedFromHash: text('rotated_from_hash'),
  },
  (t) => [uniqueIndex('calendar_feed_tokens_hash_uq').on(t.tokenHash)],
)
/**
 * Page presence (migration 391, spec 09 COL-002). One row per open tab. Epoch milliseconds. Short
 * lived and device-local: on the sync skip list.
 */
export const presenceSessions = table(
  'presence_sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    pageId: text('page_id').notNull(),
    userId: text('user_id').notNull(),
    deviceId: text('device_id').notNull(),
    tabId: text('tab_id').notNull(),
    state: text('state').notNull(),
    cursorJson: text('cursor_json'),
    lastSeenAt: integer('last_seen_at').notNull(),
    joinedAt: integer('joined_at').notNull(),
  },
  (t) => [
    uniqueIndex('presence_sessions_tab_uq').on(t.pageId, t.userId, t.deviceId, t.tabId),
    index('presence_sessions_page_seen_idx').on(t.pageId, t.lastSeenAt),
  ],
)
export type PresenceSessionRow = typeof presenceSessions.$inferSelect

/**
 * Collaboration op log (migration 392, spec 09 COL-001). Append-only; `id` is the page's sequence
 * number. On the sync skip list: ops travel through the collab transport.
 */
export const collabOps = table(
  'collab_ops',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    pageId: text('page_id').notNull(),
    opKey: text('op_key').notNull(),
    replica: text('replica').notNull(),
    opJson: text('op_json').notNull(),
    /** The settled principal that wrote the op (migration 613); null on rows written before it. */
    actorId: text('actor_id'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('collab_ops_key_uq').on(t.pageId, t.opKey),
    index('collab_ops_page_idx').on(t.pageId, t.id),
  ],
)
export type CollabOpRow = typeof collabOps.$inferSelect

/**
 * One published database on a site (migration 398, spec 14.4 SIT-003): the view the owner named
 * (one per database, rule 1), the ticked column ids as JSON, and the row cap. The public read
 * applies the view's filter and sort before any column leaves the server, and an unticked column
 * is never sent (rule 3).
 */
export const siteDatabases = table(
  'site_databases',
  {
    workspaceId: text('workspace_id'),
    siteId: text('site_id')
      .notNull()
      .references(() => sites.id),
    databaseId: text('database_id').notNull(),
    viewId: text('view_id').notNull(),
    columns: text('columns', { mode: 'json' }).$type<string[]>().notNull(),
    maxRows: integer('max_rows').notNull().default(5000),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.siteId, t.databaseId] })],
)
export type SiteDatabaseRow = typeof siteDatabases.$inferSelect

/**
 * One file a site serves from its own address (migration 399, spec 14.4 SIT-004). `path` carries
 * the content hash, so the cache header can allow a year (rule 1); `licence` is the line a font
 * must carry (rule 3); `source` records where the bytes came from (an upload or a workspace
 * image id), for the asset list in the settings.
 */
export const siteAssets = table(
  'site_assets',
  {
    workspaceId: text('workspace_id'),
    siteId: text('site_id')
      .notNull()
      .references(() => sites.id),
    assetId: text('asset_id').notNull(),
    kind: text('kind').$type<'image' | 'font' | 'media'>().notNull(),
    path: text('path').notNull(),
    filename: text('filename').notNull(),
    mime: text('mime').notNull(),
    bytes: integer('bytes').notNull(),
    hash: text('hash').notNull(),
    licence: text('licence'),
    source: text('source'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.siteId, t.assetId] }),
    uniqueIndex('site_assets_path_uq').on(t.siteId, t.path),
  ],
)
export type SiteAssetRow = typeof siteAssets.$inferSelect

/** Asset bytes by content hash: an asset used by two sites is stored once (rule 9). */
export const siteAssetBlobs = table('site_asset_blobs', {
  hash: text('hash').primaryKey(),
  mime: text('mime').notNull(),
  bytes: integer('bytes').notNull(),
  dataBase64: text('data_base64').notNull(),
  createdAt: integer('created_at').notNull(),
})
export type SiteAssetBlobRow = typeof siteAssetBlobs.$inferSelect

/**
 * Collab seed marker (migration 393, spec 09 COL-001). One row per page whose blocks were turned into
 * the first ops of its log. On the sync skip list.
 */
export const collabSeeds = table('collab_seeds', {
  pageId: text('page_id').primaryKey(),
  seededAt: integer('seeded_at').notNull(),
  blockCount: integer('block_count').notNull(),
  opCount: integer('op_count').notNull(),
})
export type CollabSeedRow = typeof collabSeeds.$inferSelect

/** Live editing switch per page workspace (migration 394). No row means off. On the sync skip list. */
export const collabFlags = table('collab_flags', {
  workspaceId: text('workspace_id').primaryKey(),
  live: integer('live', { mode: 'boolean' }).notNull().default(false),
  updatedAt: integer('updated_at').notNull(),
})
export type CollabFlagRow = typeof collabFlags.$inferSelect

/**
 * An inbound webhook endpoint (migration 400, spec 14.6 WHK-007): the workspace's receiver for
 * another service's call. The path token is stored only as its SHA-256 hash; the signature
 * secret is sealed like an outbound secret and no read path returns it.
 */
export const inboundEndpoints = table(
  'inbound_endpoints',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    label: text('label').notNull(),
    scheme: text('scheme').notNull().default('path'),
    pathTokenHash: text('path_token_hash').notNull(),
    secretEnc: text('secret_enc'),
    enabled: integer('enabled', { mode: 'boolean' }).notNull(),
    lastCalledAt: integer('last_called_at'),
    lastStatus: text('last_status'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('inbound_endpoints_token_idx').on(t.pathTokenHash),
    index('inbound_endpoints_workspace_idx').on(t.workspaceId),
  ],
)
export type InboundEndpointRow = typeof inboundEndpoints.$inferSelect

/**
 * One accepted inbound call per (endpoint, idempotency key) (migration 400, WHK-007 rule 6):
 * the idempotency ledger. The row records the event the call produced, so a retry answers with
 * the first call's result and emits nothing twice.
 */
export const inboundCalls = table(
  'inbound_calls',
  {
    endpointId: text('endpoint_id').notNull(),
    idemKey: text('idem_key').notNull(),
    eventId: text('event_id').notNull(),
    calledAt: integer('called_at').notNull(),
    status: text('status').notNull(),
  },
  (t) => [primaryKey({ columns: [t.endpointId, t.idemKey] })],
)
export type InboundCallRow = typeof inboundCalls.$inferSelect

/**
 * A pinned relation between two pages (spec 04.36 PGS-473, migration 203). One row per pair:
 * symmetric unless `oneWay`, in which case it reads from `pageId` to `otherId` only. Device-local
 * and workspace-scoped; no page text lives here.
 */
export const pageRelations = table(
  'page_relations',
  {
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    otherId: text('other_id').notNull(),
    oneWay: integer('one_way', { mode: 'boolean' }).notNull().default(false),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.pageId, t.otherId] }),
    index('page_relations_other_idx').on(t.otherId),
  ],
)
export type PageRelationRow = typeof pageRelations.$inferSelect

/**
 * Stored edges of kind `relation` (KNW-531, migration 690): one row per target of a relation, kept
 * in step by diffing each edit. A two-way relation's reverse edge is virtual and has no row.
 */
export const pageRelationEdges = table(
  'page_relation_edges',
  {
    workspaceId: text('workspace_id').notNull(),
    sourceId: text('source_id').notNull(),
    targetId: text('target_id').notNull(),
    kind: text('kind').notNull().default('relation'),
    propertyName: text('property_name').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.sourceId, t.targetId, t.kind, t.propertyName] }),
    index('page_relation_edges_target_idx').on(t.workspaceId, t.targetId),
  ],
)

/** A related-panel row one person hid (spec 04.36 PGS-471 rule 5, migration 203). */
export const relatedHidden = table(
  'related_hidden',
  {
    workspaceId: text('workspace_id').notNull(),
    userId: text('user_id').notNull(),
    pageId: text('page_id').notNull(),
    otherId: text('other_id').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.pageId, t.otherId] })],
)
export type RelatedHiddenRow = typeof relatedHidden.$inferSelect
/**


/**
 * One time secrets (migration 325, specs 27.55 and 27.99, ENC-540 to ENC-549). One row per secret:
 * its read limit and count, its expiry, and when it was revoked, used or last read. `ciphertext` is
 * opaque to the service because the item key lives in the link fragment, and `owner_id` is the verified
 * principal's actor id, set by the route and never read from a request body.
 */
export const oneTimeSecrets = table(
  'one_time_secrets',
  {
    id: text('id').primaryKey(),
    ownerId: text('owner_id').notNull(),
    title: text('title'),
    readLimit: text('read_limit').notNull(),
    readCount: integer('read_count').notNull().default(0),
    ciphertext: text('ciphertext').notNull(),
    expiresAt: integer('expires_at').notNull(),
    createdAt: integer('created_at').notNull(),
    revokedAt: integer('revoked_at'),
    usedAt: integer('used_at'),
    lastReadAt: integer('last_read_at'),
  },
  (t) => [index('idx_one_time_secrets_owner').on(t.ownerId)],
)

export type OneTimeSecretRow = typeof oneTimeSecrets.$inferSelect

/**
 * Exam plan versions (migration 354, spec 19/03 PLN-125): every regenerated plan, with the inputs it
 * was made from and the plan itself, so the previous version stays readable for comparison. The
 * newest three are kept per exam; older ones are pruned with a note. A version whose exam row is
 * gone is orphaned and is never offered for regeneration.
 */
export const prepPlanVersions = table(
  'prep_plan_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    examId: integer('exam_id').notNull(),
    /** When this version was computed. */
    createdAt: text('created_at').notNull(),
    /** What produced it: 'exam-prep' for the review planner. */
    mode: text('mode').notNull(),
    /** Hash of the inputs, so two regenerations from the same state are recognisable. */
    inputsHash: text('inputs_hash').notNull(),
    /** The inputs themselves, as JSON: seen cards, mean recall, days left, per-day limit. */
    inputsJson: text('inputs_json').notNull(),
    /** The plan, as JSON. */
    planJson: text('plan_json').notNull(),
  },
  (t) => [index('prep_plan_versions_exam_idx').on(t.examId, t.createdAt)],
)
export type PrepPlanVersionRow = typeof prepPlanVersions.$inferSelect

/** A workspace's page status values (spec 04.35 PGS-460, migration 204). Keys are fixed; label and color are the workspace's. */
export const workspaceStatuses = table(
  'workspace_statuses',
  {
    workspaceId: text('workspace_id').notNull(),
    key: text('key').notNull(),
    label: text('label').notNull(),
    color: text('color').notNull(),
    position: integer('position').notNull(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.key] })],
)
export type WorkspaceStatusRow = typeof workspaceStatuses.$inferSelect

/** A page's status when it is not none (PGS-460 rule 5). */
export const pageStatus = table(
  'page_status',
  {
    pageId: text('page_id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    statusKey: text('status_key').notNull(),
    changedBy: text('changed_by').notNull(),
    changedAt: integer('changed_at').notNull(),
  },
  (t) => [index('page_status_ws_idx').on(t.workspaceId, t.statusKey)],
)
export type PageStatusRow = typeof pageStatus.$inferSelect

/** A review request on a page (PGS-461, migration 204). */
export const pageApprovalRequests = table(
  'page_approval_requests',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    pageId: text('page_id').notNull(),
    requestedBy: text('requested_by').notNull(),
    /** A calendar day, `YYYY-MM-DD`, in the workspace's day (PGS-462 rule 1). */
    dueDate: text('due_date'),
    note: text('note'),
    state: text('state').$type<'open' | 'approved' | 'changes' | 'canceled'>().notNull(),
    /** The page's edit time at the request, so a later edit flags the earlier approvals. */
    pageUpdatedAt: integer('page_updated_at').notNull(),
    requestedAt: integer('requested_at').notNull(),
    closedAt: integer('closed_at'),
    overdueNotifiedAt: integer('overdue_notified_at'),
  },
  (t) => [index('page_approval_requests_page_idx').on(t.pageId, t.state)],
)
export type PageApprovalRequestRow = typeof pageApprovalRequests.$inferSelect

/** One named reviewer of a review and their vote (PGS-461). */
export const reviewVotes = table(
  'review_votes',
  {
    workspaceId: text('workspace_id'),
    reviewId: text('review_id').notNull(),
    userId: text('user_id').notNull(),
    vote: text('vote').$type<'pending' | 'approve' | 'changes'>().notNull(),
    comment: text('comment'),
    votedAt: integer('voted_at'),
    snoozedUntil: integer('snoozed_until'),
  },
  (t) => [
    primaryKey({ columns: [t.reviewId, t.userId] }),
    index('review_votes_user_idx').on(t.userId),
  ],
)
export type ReviewVoteRowDb = typeof reviewVotes.$inferSelect

/** The review interval, last review and verification of a page (PGS-463, PGS-464). */
export const pageFreshness = table('page_freshness', {
  pageId: text('page_id').primaryKey(),
  workspaceId: text('workspace_id').notNull(),
  intervalDays: integer('interval_days'),
  lastReviewedAt: integer('last_reviewed_at'),
  lastReviewedBy: text('last_reviewed_by'),
  verifiedBy: text('verified_by'),
  verifiedAt: integer('verified_at'),
  verifiedUntil: integer('verified_until'),
})
export type PageFreshnessRow = typeof pageFreshness.$inferSelect
/**
 * Auto tag patterns (migration 327, RLS-003). One pattern per row, keyed by `patternKey` (the sync
 * natural key `pat:<patternKey>`). `matchesJson` is a JSON array of strings or numbers. Deletes are
 * tombstones (`deletedAt`) so sync carries them; the partial unique index frees the key.
 */
export const captureAutoTagPatterns = table(
  'capture_auto_tag_patterns',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    patternKey: text('pattern_key').notNull(),
    tag: text('tag').notNull(),
    matchesJson: text('matches_json').notNull(),
    enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    deletedAt: text('deleted_at'),
  },
  (t) => [
    uniqueIndex('capture_auto_tag_patterns_key_uq')
      .on(t.patternKey)
      .where(sql`"deleted_at" IS NULL`),
  ],
)
export type CaptureAutoTagPatternRow = typeof captureAutoTagPatterns.$inferSelect

/**
 * The course change log (spec 21 LMS-167): one append-only row per authoring change, naming the
 * course, the version it belongs to, who changed it, what they did and what it touched. A
 * correction is a new row, and the log deletes with its course.
 */
export const authoringLog = table(
  'authoring_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    version: text('version'),
    actorId: text('actor_id').notNull(),
    action: text('action').notNull(),
    targetKind: text('target_kind'),
    targetId: text('target_id'),
    at: text('at').notNull(),
  },
  (t) => [index('authoring_log_course_idx').on(t.courseId, t.at)],
)

/**
 * Weakness snapshots (migration 334, spec 46.06 MTC-605). One row per owner per calendar day with the
 * counts the weakness page derives, so a trend can be read back. `owner_id` is the verified principal's
 * actor id, set by the route and never read from a request body; a second snapshot on the same day
 * replaces the first (`weakness_snapshots_owner_day_idx`).
 */
export const weaknessSnapshots = table(
  'weakness_snapshots',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id'),
    ownerId: text('owner_id').notNull(),
    day: text('day').notNull(),
    takenAt: text('taken_at').notNull(),
    totalCards: integer('total_cards').notNull(),
    leechCount: integer('leech_count').notNull(),
    overconfidentCards: integer('overconfident_cards').notNull(),
    leechThreshold: integer('leech_threshold').notNull(),
  },
  (t) => [uniqueIndex('weakness_snapshots_owner_day_idx').on(t.ownerId, t.day)],
)
export type WeaknessSnapshotRow = typeof weaknessSnapshots.$inferSelect

/**
 * Per-device settings the planner day surfaces keep for the owner (spec 08.05, AMB-501/504/506).
 *
 * Three small documents - the fitted energy curve, the night guard preferences and the exam windows -
 * stored one row per key rather than a column each, because they are read whole, written whole, and
 * their shape belongs to core, not to SQL. The key is validated at the route, and the value is the
 * exact JSON the client already wrote to localStorage, so the move off the device is a read and a
 * write in the same shape.
 */
/**
 * The three planner documents the day surfaces read and write whole (spec 08.05, AMB-501/504/506),
 * one row per key per seat (#8197).
 *
 * The table was keyed on `key` alone, so the whole install held at most three rows and every
 * workspace and every seat read and wrote the same ones: a write in a second workspace replaced the
 * first's document, and the `workspace_id` column that would have said whose it was was written by
 * nothing. `learner_id` is the seat, and the two partial indexes are the two shapes a row can have:
 *
 *  - no workspace and no learner: the install's own document, which is the row every install already
 *    has, because an owner session holds no workspace to name it with;
 *  - a learner id: one member's own document in their workspace.
 *
 * Two indexes rather than one key over all three columns because SQLite treats every NULL as
 * distinct: a unique index over a nullable column does not constrain two NULLs, so each shape needs
 * its own - the split 780, 782, 783 and 787 use.
 */
export const plannerDayStore = table(
  'planner_day_store',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    /** The seat this document belongs to. NULL is the install's own seat, not a missing value. */
    learnerId: text('learner_id'),
    key: text('key').notNull(),
    value: text('value').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    uniqueIndex('planner_day_store_own_uq')
      .on(t.key)
      .where(sql`"workspace_id" IS NULL AND "learner_id" IS NULL`),
    uniqueIndex('planner_day_store_learner_uq')
      .on(t.workspaceId, t.learnerId, t.key)
      .where(sql`"learner_id" IS NOT NULL`),
  ],
)

/**
 * Self-regulated learning sessions (migration 271, spec 46.01 MTC-107). One row per sitting of the SRL
 * studio: the forethought plan as the learner set it, then, on completion, the maturity index computed
 * from the three phase scores (0..1, the engine's own scale). `owner_id` is the verified principal's
 * actor id, set by the route and never read from a request body. Sessions are the learner's own record,
 * so the history is `(owner_id, started_at)` and the row is never deleted by the studio.
 */
export const srlSessions = table(
  'srl_sessions',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id'),
    ownerId: text('owner_id').notNull(),
    challengeId: text('challenge_id').notNull(),
    goalOrientation: text('goal_orientation').notNull(),
    goalStatement: text('goal_statement').notNull(),
    copesJson: text('copes_json').notNull(),
    checkpointIdsJson: text('checkpoint_ids_json').notNull(),
    attributionId: text('attribution_id'),
    selfEvaluation: real('self_evaluation').notNull().default(0.5),
    adaptivePlan: text('adaptive_plan').notNull().default(''),
    status: text('status').$type<'active' | 'completed'>().notNull().default('active'),
    startedAt: text('started_at').notNull(),
    completedAt: text('completed_at'),
    metricsJson: text('metrics_json'),
  },
  (t) => [index('srl_sessions_owner_started_idx').on(t.ownerId, t.startedAt)],
)
export type SrlSessionRow = typeof srlSessions.$inferSelect
// ==== lane L26 / spec 26 discovery additions (append-only region) ===============
// Kept at the tail on purpose: additive only, no edits above this line, so a
// forward merge of main never conflicts with other lanes' schema work.
/**
 * Discovered peers (migration 421, spec 26 DISC-001/DISC-005): one row per service instance seen
 * on the local network. A row is a candidate and nothing more: it never proves identity and never
 * authorizes a session (DISC-073 rule 3). Device-local: what this device can see on its own
 * network says nothing about another device's network, so the table is on the sync skip list.
 */
export const discoveredPeers = table(
  'discovered_peers',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The service instance label, as advertised. Renames create a new instance name. */
    instanceName: text('instance_name').notNull(),
    /** The DNS-SD service type, e.g. `_learninghub-sync._tcp` (DISC-008). */
    serviceType: text('service_type').notNull(),
    /** The transport that saw the peer, e.g. `lan`. */
    transport: text('transport').notNull(),
    /** Resolved host name, absent until an SRV record arrives. */
    host: text('host'),
    /** Resolved port, absent until an SRV record arrives. */
    port: integer('port'),
    /** The TXT record as a JSON object of key/value strings; no content ever goes here. */
    txt: text('txt').notNull().default('{}'),
    /** First sighting, epoch ms. */
    firstSeen: integer('first_seen').notNull(),
    /** Last live response, epoch ms; a cache read never moves it (DISC-005 rule 5). */
    lastSeen: integer('last_seen').notNull(),
    /** found on a PTR, resolved on SRV and TXT, lost on expiry or goodbye (DISC-005). */
    state: text('state').$type<'found' | 'resolved' | 'lost'>().notNull().default('found'),
  },
  (t) => [
    uniqueIndex('discovered_peers_instance_uq').on(t.serviceType, t.instanceName),
    index('discovered_peers_last_seen_idx').on(t.lastSeen),
  ],
)
export type DiscoveredPeerRow = typeof discoveredPeers.$inferSelect

/**
 * This device's discovery identity (migration 422, spec 26 DISC-003/DISC-007/DISC-008): one row per
 * install, and its absence means the default name has never been stored. `device_id` is the opaque
 * stable id hash advertised as `did`, never a serial or MAC (DISC-008 rule 5); a rename changes the
 * display name and the conflict suffix and leaves `device_id` alone (DISC-003 rule 7).
 */
export const peerIdentity = table('peer_identity', {
  id: text('id').primaryKey().default('default'),
  /** Opaque stable device id hash (hex). Survives every rename; a reinstall rotates it. */
  deviceId: text('device_id').notNull(),
  /** The name advertised and shown on peers (DISC-007); validated in core before it is saved. */
  displayName: text('display_name').notNull(),
  /** 0 for the name as chosen, N for the Nth conflict suffix granted (DISC-003). */
  nameConflictSuffix: integer('name_conflict_suffix').notNull().default(0),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})
export type PeerIdentityRow = typeof peerIdentity.$inferSelect

/**
 * Local sync session records (migration 423, spec 26 LSYN-002 rule 2): one row per terminal
 * session, with the bytes each way, the last acknowledged chunk, the failure code and the merge
 * counts. Device-local: it is this device's own account of one exchange.
 */
export const syncConflicts = table(
  'sync_conflicts',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    peerId: text('peer_id').notNull(),
    subjectTable: text('subject_table').notNull(),
    subjectId: text('subject_id').notNull(),
    field: text('field').notNull(),
    winner: text('winner').$type<'incoming' | 'local'>().notNull(),
    localValue: text('local_value'),
    remoteValue: text('remote_value'),
    createdAt: integer('created_at').notNull(),
    resolvedAt: integer('resolved_at'),
    resolution: text('resolution').$type<'keep_local' | 'keep_remote' | 'kept_both'>(),
  },
  (t) => [index('sync_conflicts_unresolved_idx').on(t.resolvedAt, t.createdAt)],
)
export type SyncConflictRow = typeof syncConflicts.$inferSelect

export const syncSessions = table(
  'sync_sessions',
  {
    id: text('id').primaryKey(),
    peerId: text('peer_id').notNull(),
    transport: text('transport').notNull(),
    role: text('role').$type<'host' | 'guest'>().notNull(),
    state: text('state').$type<'done' | 'failed'>().notNull(),
    startedAt: integer('started_at').notNull(),
    endedAt: integer('ended_at').notNull(),
    bytesIn: integer('bytes_in').notNull().default(0),
    bytesOut: integer('bytes_out').notNull().default(0),
    lastAckedChunk: integer('last_acked_chunk'),
    lastErrorCode: text('last_error_code'),
    lastErrorMessage: text('last_error_message'),
    inserted: integer('inserted').notNull().default(0),
    updated: integer('updated').notNull().default(0),
    tombstoned: integer('tombstoned').notNull().default(0),
    cardsToReplay: integer('cards_to_replay').notNull().default(0),
  },
  (t) => [
    index('sync_sessions_peer_ended_idx').on(t.peerId, t.endedAt),
    index('sync_sessions_ended_idx').on(t.endedAt),
  ],
)
export type SyncSessionRow = typeof syncSessions.$inferSelect

/**
 * The local sync history-event stream (migration 424, spec 26 LSYN-030): an append-only log of
 * what changed, read with a cursor. It names the table, the row and the columns; the record stays
 * the only source of truth for the values.
 */
export const syncEvents = table(
  'sync_events',
  {
    seq: integer('seq').primaryKey({ autoIncrement: true }),
    id: text('id').notNull().unique(),
    kind: text('kind').notNull(),
    subjectTable: text('subject_table').notNull(),
    subjectId: text('subject_id').notNull(),
    /** JSON array of the column names that changed; empty when the event is "this row arrived". */
    changed: text('changed').notNull().default('[]'),
    peerId: text('peer_id'),
    hlc: integer('hlc').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [
    index('sync_events_at_idx').on(t.at),
    index('sync_events_subject_idx').on(t.subjectTable, t.subjectId),
  ],
)
export type SyncEventRow = typeof syncEvents.$inferSelect

/**
 * Where each event-stream listener has read up to (migration 425, spec 26 LSYN-030): one row per
 * listener name, so a listener that misses events can report the cursor it lost rather than
 * silently starting again from the beginning.
 */
export const syncListenerCursors = table('sync_listener_cursors', {
  listener: text('listener').primaryKey(),
  cursor: text('cursor').notNull(),
  updatedAt: integer('updated_at').notNull(),
})
export type SyncListenerCursorRow = typeof syncListenerCursors.$inferSelect
// ==== end lane L26 / spec 26 discovery additions ===============================

/**
 * Feature flags and the surfaces they gate (spec FFL-001 / FFL-002, unit T6). The rows are the
 * store `@learning-hub/core/flags/evaluate` reads a snapshot from; migration 535 creates the table
 * on an existing database.
 */
export const featureFlags = table(
  'feature_flags',
  {
    name: text('name').notNull(),
    /**
     * The workspace whose flags these are (#6956). Required: a switch that has to apply install-wide
     * is config, not a flag. The key is `(workspace_id, name)`, so two workspaces may each hold a
     * flag of the same name and one workspace cannot hold two.
     */
    workspaceId: text('workspace_id').notNull(),
    gates: text('gates').notNull().default(''),
    ownerId: text('owner_id').notNull(),
    createdAt: text('created_at').notNull(),
    surfaces: text('surfaces').notNull().default(''),
    rolloutPercent: integer('rollout_percent').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.name] })],
)

/**
 * Reading order per page (migration 412, spec 18/07 RAX-003). One row per change: the current order is the
 * highest `version`, and `kind` records whether the row is a correction or the undo of one. `blockIds` is the
 * JSON array of block ids in reading order, empty when the page is back to its detected order, so the
 * extracted text is never stored twice. Append-only, so it syncs without tombstones and a second device sees
 * the same history.
 */
export const pdfReadingOrder = table(
  'pdf_reading_order',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    documentId: text('document_id').notNull(),
    page: integer('page').notNull(),
    version: integer('version').notNull(),
    blockIds: text('block_ids').notNull(),
    kind: text('kind').notNull().default('correct'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('pdf_reading_order_version_uq').on(t.documentId, t.page, t.version)],
)
export type PdfReadingOrderRow = typeof pdfReadingOrder.$inferSelect

/**
 * One stored result version of an attempt (ARE-053). Grading writes version 1;
 * every later correction is a new version beside it, so a learner who saw a
 * score keeps seeing it as history with the reason it changed.
 */
export const examResultVersions = table(
  'exam_result_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    /** initial, answer_key_corrected or teacher_override. */
    reason: text('reason').notNull(),
    score: text('score', { mode: 'json' }).notNull(),
    /** Per-question outcomes frozen with this version. */
    questions: text('questions', { mode: 'json' }).notNull(),
    /** The line the learner reads when a score changed. */
    note: text('note').notNull().default(''),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('exam_result_versions_attempt_version_uq').on(t.attemptId, t.version)],
)
export type ExamResultVersionRow = typeof examResultVersions.$inferSelect

/**
 * A teacher's judgement on one question of an attempt (ARE-054). The reason is
 * required, and the row belongs to the result version it produced, so the
 * learner can always read why a mark differs from the machine grade.
 */
export const examScoreOverrides = table(
  'exam_score_overrides',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    resultVersion: integer('result_version').notNull(),
    /** The question's stable id, so an override survives a re-edit. */
    stableId: text('stable_id').notNull(),
    /** correct, wrong, or a fraction of the question's credit from 0 to 1. */
    credit: text('credit').notNull(),
    reason: text('reason').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('exam_score_overrides_attempt_idx').on(t.attemptId)],
)
export type ExamScoreOverrideRow = typeof examScoreOverrides.$inferSelect

/**
 * Append-only log of everything grading-relevant that happened to an attempt
 * (ARE-058): start, saves, submit, expiry, grading runs, regrades, overrides.
 * Server timestamps only, and the rows go with the attempt when it is deleted.
 */
export const examAttemptLog = table(
  'exam_attempt_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    /** started, saved, submitted, expired, grading_started, graded, failed, regraded, overridden. */
    event: text('event').notNull(),
    /** Free-form detail: the answer count saved, the version written, the reason. */
    detail: text('detail').notNull().default(''),
    at: text('at').notNull(),
  },
  (t) => [index('exam_attempt_log_attempt_idx').on(t.attemptId)],
)
export type ExamAttemptLogRow = typeof examAttemptLog.$inferSelect

/**
 * One integrity event of a sitting (spec 24/18 ARE-196, ARE-201, 24/41 ARE-347).
 *
 * What is stored is a kind, a server instant and - for a leave - how long focus
 * was away. There is no content column and there will not be one: no keystroke,
 * no screenshot, no window title, no other app's name. A kind outside the
 * module's `RECORDED_KINDS` is refused before it reaches this table, so a row
 * here is always one of the three the spec allows.
 *
 * `consent` is the learner's answer to the disclosure and is kept even when it
 * is a decline: a decline is the record that nothing was collected, and without
 * it "records nothing" would be indistinguishable from "the client never asked".
 * `granted` is null on every other kind.
 */
export const examIntegrityEvents = table(
  'exam_integrity_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    /** The sitting's workspace, so a teacher's read is scoped without a join. */
    // Nullable since 816/817: the install's own rows answer null (#8304). A fresh database is
    // built from this file, so the constraint and the default have to be absent here too.
    workspaceId: text('workspace_id'),
    /** consent, statement or leave. */
    kind: text('kind').notNull(),
    /** Server instant: the client's clock never writes this column. */
    at: text('at').notNull(),
    /** A leave's length in milliseconds; null on every other kind. */
    durationMs: integer('duration_ms'),
    /** On a consent row, whether the learner granted it. */
    granted: integer('granted', { mode: 'boolean' }),
    /** The disclosure version the learner answered (ARE-540 rule 5). */
    disclosureVersion: text('disclosure_version'),
  },
  (t) => [
    index('exam_integrity_events_attempt_idx').on(t.attemptId),
    index('exam_integrity_events_attempt_kind_idx').on(t.attemptId, t.kind),
    index('exam_integrity_events_workspace_idx').on(t.workspaceId),
  ],
)
export type ExamIntegrityEventRow = typeof examIntegrityEvents.$inferSelect

/**
 * One oral answer and the rubric mark it received (spec 24/15 ARE-174, ARE-177,
 * ARE-178, ARE-181).
 *
 * The recording is referenced, never stored: `media_ref` names where the device
 * keeps it and `media_deleted_at` says when the bytes went, so deleting a
 * recording leaves the answer, its transcript and its grade intact (ARE-178
 * rule 4). The rubric and the mark are stored as they stood when the mark was
 * given, so editing a rubric never regrades an answer that was already marked
 * (ARE-177 rule 4). `practice` keeps a self-graded practice run out of a
 * teacher's aggregates.
 */
export const examOralAnswers = table(
  'exam_oral_answers',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    // Nullable since 816/817: the install's own rows answer null (#8304). A fresh database is
    // built from this file, so the constraint and the default have to be absent here too.
    workspaceId: text('workspace_id'),
    /** The question this answer belongs to, which is the card id in a sitting. */
    cardId: integer('card_id').notNull(),
    sectionId: text('section_id').notNull(),
    /** recording, transcript or typed. */
    kind: text('kind').notNull(),
    transcript: text('transcript').notNull().default(''),
    /** Where the device keeps the recording; null for a typed answer. */
    mediaRef: text('media_ref'),
    durationMs: integer('duration_ms'),
    /** keep, after_grading or days (ARE-178). */
    retention: text('retention', { mode: 'json' }).$type<OralRetention>().notNull(),
    recordedAt: text('recorded_at').notNull(),
    /** The rubric as it stood when it was applied to this answer. */
    rubric: text('rubric', { mode: 'json' }).$type<OralRubric>(),
    mark: text('mark', { mode: 'json' }).$type<OralRubricMark>(),
    /** Who marked it; null while it waits for a person. */
    graderId: text('grader_id'),
    gradedAt: text('graded_at'),
    comment: text('comment').notNull().default(''),
    practice: integer('practice', { mode: 'boolean' }).notNull().default(false),
    mediaDeletedAt: text('media_deleted_at'),
  },
  (t) => [
    uniqueIndex('exam_oral_answers_attempt_card_uq').on(t.attemptId, t.cardId),
    index('exam_oral_answers_workspace_idx').on(t.workspaceId),
  ],
)
export type ExamOralAnswerRow = typeof examOralAnswers.$inferSelect

/** A comment, block or page handed to one person to check (spec 09 COL-036). */
export const reviewRequests = table(
  'review_requests',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id'),
    /** comment, block or page. */
    targetKind: text('target_kind').notNull(),
    targetId: text('target_id').notNull(),
    pageId: text('page_id')
      .notNull()
      .references(() => workspacePages.id),
    assigneeId: text('assignee_id').notNull(),
    assignerId: text('assigner_id').notNull(),
    dueAt: integer('due_at'),
    /** requested, accepted, done or declined. */
    state: text('state').notNull(),
    declineReason: text('decline_reason'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [
    index('review_requests_page_idx').on(t.pageId, t.state),
    index('review_requests_assignee_idx').on(t.assigneeId, t.state),
  ],
)
export type ReviewRequestRow = typeof reviewRequests.$inferSelect

/**
 * A deck's change log (spec 10.52 CHS-001): one row per change to the deck's shape, written in
 * plain words at the moment it happened. Append-only, and it deletes with its deck. No row here
 * records a review, a grade or any per-card study state: the log answers what changed in the deck,
 * never who studied what.
 */
export const deckChangeLog = table(
  'deck_change_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    deckId: integer('deck_id')
      .notNull()
      .references(() => decks.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    /** Rendered plain words, frozen at write time: the reader's line, not an event name. */
    summary: text('summary').notNull(),
    count: integer('count').notNull().default(0),
    /** Null for a solo learner's workspace; the view hides the column entirely (CHS-001 rule 3). */
    actorId: text('actor_id'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('deck_change_log_deck_idx').on(t.deckId, t.createdAt)],
)

/**
 * Host-side reach record (spec 10.109 WDN-002): one row per opaque subscriber
 * id a host has served, so a publisher can be told how many people a takedown
 * affects without ever being told who they are. No handle, no name, no address.
 */
export const shareChannelHostSubscribers = table(
  'share_channel_host_subscribers',
  {
    channelId: text('channel_id').notNull(),
    /** Opaque install id generated by the subscriber; never a handle. */
    subscriberId: text('subscriber_id').notNull(),
    firstSeenAt: text('first_seen_at').notNull(),
    lastSeenAt: text('last_seen_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.channelId, t.subscriberId] })],
)

/**
 * A peer review round on a shared page (spec 09 COL-1070 to COL-1075): one author, one to five
 * reviewers, one rubric. The assignment rows themselves are main's `review_requests` (one per
 * reviewer, state machine and inbox included); this table holds only what that model has no place
 * for - the rubric, the named/anonymous mode, the due date and the round's own cancellation.
 */
export const peerReviewRounds = table(
  'peer_review_rounds',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    authorId: text('author_id').notNull(),
    mode: text('mode').$type<'named' | 'anonymous'>().notNull().default('named'),
    dueAt: integer('due_at'),
    /** The rubric as JSON, fixed once the first review lands (spec 09 COL-1071). */
    rubric: text('rubric', { mode: 'json' })
      .$type<{ name: string; comment?: string }[]>()
      .notNull(),
    /**
     * The reviewers, each with the `review_requests` row that carries them into main's review
     * inbox. The round owns the rubric; the request owns the assignment, its state and its due date.
     */
    reviewers: text('reviewers', { mode: 'json' })
      .$type<{ reviewerId: string; requestId: string }[]>()
      .notNull()
      .default([]),
    cancelledAt: integer('cancelled_at'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('peer_review_rounds_page_idx').on(t.pageId, t.createdAt)],
)
export type PeerReviewRoundRow = typeof peerReviewRounds.$inferSelect

/**
 * One reviewer's answer to a round: a draft until submitted, editable for fifteen minutes after,
 * hidden from the author until the author opens it (COL-1072 to COL-1075).
 */
export const peerReviewScores = table(
  'peer_review_scores',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id'),
    roundId: text('round_id').notNull(),
    reviewerId: text('reviewer_id').notNull(),
    status: text('status').$type<'draft' | 'submitted' | 'withdrawn'>().notNull().default('draft'),
    scores: text('scores', { mode: 'json' })
      .$type<{ index: number; score: number; comment?: string }[]>()
      .notNull(),
    versionId: text('version_id'),
    submittedAt: integer('submitted_at'),
    openedAt: integer('opened_at'),
    withdrawnAt: integer('withdrawn_at'),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [index('peer_review_scores_round_idx').on(t.roundId, t.status)],
)
export type PeerReviewScoreRow = typeof peerReviewScores.$inferSelect

/** A turn in of a shared page (spec 09 COL-1080 to COL-1085): the frozen copy plus its history. */
export const pageTurnIns = table(
  'page_turn_ins',
  {
    id: text('id').primaryKey(),
    assignmentId: text('assignment_id').notNull(),
    pageId: text('page_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    submittedBy: text('submitted_by').notNull(),
    /** The members the turn in counts for: everyone on the page at that moment. */
    memberIds: text('member_ids', { mode: 'json' }).$type<string[]>().notNull().default([]),
    /** The class's teachers, who read the frozen copy and may split the credit. */
    teacherIds: text('teacher_ids', { mode: 'json' }).$type<string[]>().notNull().default([]),
    /** The page as it read at turn in; the teacher reads this, never the live page. */
    frozen: text('frozen', { mode: 'json' })
      .$type<{
        pageId: string
        versionId: string
        title: string
        markdown: string
        frozenAtMs: number
      }>()
      .notNull(),
    versionId: text('version_id').notNull(),
    state: text('state').$type<'turned_in' | 'withdrawn'>().notNull().default('turned_in'),
    attemptNo: integer('attempt_no').notNull().default(1),
    dueAt: integer('due_at'),
    closesAt: integer('closes_at'),
    zone: text('zone'),
    late: integer('late', { mode: 'boolean' }).notNull().default(false),
    /** A teacher's hand split of the credit, when they made one. */
    credit: text('credit', { mode: 'json' }).$type<{ memberId: string; share: number }[] | null>(),
    submittedAt: integer('submitted_at').notNull(),
    openedAt: integer('opened_at'),
    withdrawnAt: integer('withdrawn_at'),
    reopenedAt: integer('reopened_at'),
  },
  (t) => [
    index('page_turn_ins_assignment_idx').on(t.assignmentId, t.submittedAt),
    index('page_turn_ins_page_idx').on(t.pageId, t.submittedAt),
  ],
)
export type PageTurnInRow = typeof pageTurnIns.$inferSelect

/**
 * An assignment a page can be turned in to (issue #5695): the row that owns who the teachers are
 * and when the work is due. A turn in reads both from here and never from its own request, so the
 * person handing work in cannot choose who grades it or move the deadline.
 */
export const pageAssignments = table(
  'page_assignments',
  {
    workspaceId: text('workspace_id').notNull(),
    id: text('id').notNull(),
    title: text('title').notNull().default(''),
    /** The people who open, reopen and split the turn ins; set by a workspace admin. */
    teacherIds: text('teacher_ids', { mode: 'json' }).$type<string[]>().notNull().default([]),
    dueAt: integer('due_at'),
    closesAt: integer('closes_at'),
    zone: text('zone'),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.id] })],
)
export type PageAssignmentRow = typeof pageAssignments.$inferSelect

/** A member's name and color in one page workspace (spec 09 COL-1110 to COL-1115). */
export const pageWorkspacePresence = table(
  'page_workspace_presence',
  {
    workspaceId: text('workspace_id').notNull(),
    memberId: text('member_id').notNull(),
    displayName: text('display_name'),
    colorIndex: integer('color_index'),
    young: integer('young', { mode: 'boolean' }).notNull().default(false),
    joinedAt: integer('joined_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    removedAt: integer('removed_at'),
  },
  (t) => [
    index('page_workspace_presence_active_idx').on(t.workspaceId, t.removedAt),
    primaryKey({ columns: [t.workspaceId, t.memberId] }),
  ],
)

/**
 * The glossary's terms (spec 18.57, TXM-001 to TXM-008): one row per term in a workspace, keyed by
 * the id the core derives from the document and the folded spelling. The definition, tags, anchor
 * and two-way links are the reader's own words.
 */
export const terms = table(
  'terms',
  {
    workspaceId: text('workspace_id').notNull(),
    id: text('id').notNull(),
    documentId: text('document_id'),
    courseId: text('course_id'),
    term: text('term').notNull(),
    definition: text('definition').notNull().default(''),
    tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
    anchor: text('anchor', { mode: 'json' }).$type<{
      start: number
      end: number
      quote?: string
    } | null>(),
    links: text('links', { mode: 'json' }).$type<string[]>().notNull().default([]),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    index('terms_workspace_idx').on(t.workspaceId, t.updatedAt),
    index('terms_document_idx').on(t.workspaceId, t.documentId),
    index('terms_course_idx').on(t.workspaceId, t.courseId),
  ],
)

/**
 * The billing screen's stored invoices (spec 15, BIL-001, BIL-003, YBS-001). Rows only: this tree has
 * no payment provider, so a row is a record of a charge and never a charge made from the product.
 * Amounts are minor units with the row's currency named (BIL-003 rule 2).
 */
export const invoices = table(
  'invoices',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    number: text('number').notNull(),
    kind: text('kind').notNull().default('invoice'),
    periodStart: text('period_start').notNull(),
    periodEnd: text('period_end').notNull(),
    currency: text('currency').notNull(),
    netMinor: integer('net_minor').notNull().default(0),
    taxMinor: integer('tax_minor').notNull().default(0),
    totalMinor: integer('total_minor').notNull().default(0),
    /** The credit the provider applied to this invoice, in minor units (#8083). */
    creditAppliedMinor: integer('credit_applied_minor').notNull().default(0),
    status: text('status').notNull().default('open'),
    issuedAt: text('issued_at').notNull(),
    dueAt: text('due_at'),
    paidAt: text('paid_at'),
    buyerReference: text('buyer_reference'),
    /**
     * Kept for rows written before CBK-001 (spec 15.97): nothing writes it now, and the disputed mark
     * is an open row in `charge_disputes`, which the records list, the year roll-up and the dispute
     * panel all read. Left in place rather than dropped because a column that always reads false is
     * harmless, and a migration that removes it is a second change to the same table.
     */
    disputeOpen: integer('dispute_open', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('invoices_number_idx').on(t.workspaceId, t.number),
    index('invoices_workspace_idx').on(t.workspaceId, t.issuedAt),
  ],
)

/**
 * An invoice settled outside the provider (MKP-001 to MKP-003, spec 15.64). One row per assertion; a
 * removal appends a `settlement-reversal` row and never deletes the first, so both events stay.
 * `invoices.paid_at` stays the provider's fact and is never written from here.
 */
export const invoiceSettlements = table(
  'invoice_settlements',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    invoiceId: text('invoice_id')
      .notNull()
      .references(() => invoices.id),
    kind: text('kind').$type<'settlement' | 'settlement-reversal'>().notNull(),
    method: text('method').$type<'bank-transfer' | 'cash' | 'cheque' | 'other'>().notNull(),
    /** Calendar date (YYYY-MM-DD) the money was received. */
    settledOn: text('settled_on').notNull(),
    referenceNote: text('reference_note'),
    actorId: text('actor_id').notNull(),
    recordedAt: text('recorded_at').notNull(),
  },
  (t) => [index('invoice_settlements_invoice_idx').on(t.workspaceId, t.invoiceId, t.recordedAt)],
)
export type InvoiceSettlementRow = typeof invoiceSettlements.$inferSelect

/**
 * A tax exemption claim (TXE-001, spec 15.45). Filed `pending` by the owner with the kind, the
 * issuing authority's identifier and the evidence reference. The outcome is stored, the reasoning
 * is not. `verifiedAt` is the instant a verified claim starts to apply: invoices issued before it
 * keep charging tax.
 */
export const taxExemptionClaims = table(
  'tax_exemption_claims',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    kind: text('kind').notNull(),
    authorityId: text('authority_id').notNull(),
    evidenceRef: text('evidence_ref').notNull(),
    state: text('state').$type<'pending' | 'verified' | 'rejected'>().notNull().default('pending'),
    verifiedAt: text('verified_at'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('tax_exemption_claims_workspace_idx').on(t.workspaceId, t.createdAt)],
)
export type TaxExemptionClaimRow = typeof taxExemptionClaims.$inferSelect

/** One line of a stored invoice (BIL-001): what the charge says it is for. */
export const invoiceLines = table(
  'invoice_lines',
  {
    invoiceId: text('invoice_id')
      .notNull()
      .references(() => invoices.id),
    position: integer('position').notNull(),
    description: text('description').notNull(),
    quantity: integer('quantity').notNull().default(1),
    unitMinor: integer('unit_minor').notNull().default(0),
    amountMinor: integer('amount_minor').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.invoiceId, t.position] })],
)
export type TermRow = typeof terms.$inferSelect

/**
 * Collaboration sessions (spec 09, COL-004, COL-174, COL-1284): one row per page session, with when it
 * opened, when it closed and why. `presence_sessions` holds one row per tab and says who is here now;
 * this table says the session itself happened, which is what makes "ended" a fact with a reason rather
 * than a set of rows that stopped beating.
 *
 * Nothing in this tree writes it yet, and section 6 slice S6-J (LIB-1) recorded that as a decision
 * rather than leaving it ambiguous: the writer is the collaboration session route, which is presence
 * work owned by S6-H, so a plan-sharing slice growing a second presence writer would be the defect
 * this section exists to avoid. The table is defined and migrated and stays empty until that route
 * lands; no rule reads it, and nothing reads a plan share out of it.
 */
export const collabSessions = table(
  'collab_sessions',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id').notNull(),
    openedBy: text('opened_by').notNull(),
    startedAt: integer('started_at').notNull(),
    /** Set when the session closed; null while it is open. */
    closedAt: integer('closed_at'),
    /** 'closed-by-owner' | 'page-deleted' | 'empty' | 'expired' (core `CloseReason`). */
    closeReason: text('close_reason'),
    /** The last event sequence the session reached, so a client cursor is compared without a scan. */
    lastSeq: integer('last_seq').notNull().default(0),
  },
  (t) => [index('collab_sessions_page_idx').on(t.pageId, t.startedAt)],
)

/**
 * Per-content notification overrides (spec 09, COL-455, COL-394, COL-395): a person turning one deck,
 * page or channel down means that one, not the class. `channel` is 'in_app', 'push' or 'none'.
 */
export const notificationRoutes = table(
  'notification_routes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    ownerId: text('owner_id').notNull(),
    /** 'deck' | 'page' | 'channel' | 'room' | 'guild'. */
    contentKind: text('content_kind').notNull(),
    contentKey: text('content_key').notNull(),
    channel: text('channel').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    uniqueIndex('notification_routes_uq').on(t.ownerId, t.contentKind, t.contentKey),
    index('notification_routes_owner_idx').on(t.ownerId, t.updatedAt),
  ],
)

/**
 * A learner's study-surface state (Chunks, Resurface): one JSON record per learner and surface, with a
 * revision a write must name so two devices cannot overwrite each other. Migration 607.
 */
export const learnerStudyState = table(
  'learner_study_state',
  {
    workspaceId: text('workspace_id'),
    actorId: text('actor_id').notNull(),
    surface: text('surface').$type<'chunks' | 'resurface'>().notNull(),
    stateJson: text('state_json').notNull(),
    revision: integer('revision').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.actorId, t.surface] })],
)
export type LearnerStudyStateRow = typeof learnerStudyState.$inferSelect
// ==== C7: installed themes from the community library (spec 07.03 MKT-701) ====================
/**
 * One row per installed theme package. The manifest is kept whole so an update can be compared
 * against what was installed, and `previous_*` keeps the version an update replaced, which is what
 * makes a rollback possible inside the window theme-lifecycle.ts sets.
 */
export const onlineThemes = table(
  'online_themes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    /** The manifest's own id, stable across versions of the same theme. */
    themeId: text('theme_id').notNull(),
    name: text('name').notNull(),
    version: text('version').notNull(),
    author: text('author').notNull().default(''),
    license: text('license').notNull().default(''),
    /** The whole manifest, so an update is diffed against what was installed, not a summary. */
    manifest: text('manifest', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    /** The custom properties from tokens.json, name to value. */
    tokens: text('tokens', { mode: 'json' }).$type<Record<string, string>>().notNull(),
    /** True when the package ships an RTL variant. */
    rtl: integer('rtl').notNull().default(0),
    /** The version and manifest an update replaced; null on a first install. */
    previousVersion: text('previous_version'),
    previousManifest: text('previous_manifest', { mode: 'json' }).$type<Record<string, unknown>>(),
    /** The palette that version shipped, so a rollback restores the colours and not only the number. */
    previousTokens: text('previous_tokens', { mode: 'json' }).$type<Record<string, string>>(),
    installedAt: text('installed_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('online_themes_theme_id_idx').on(t.themeId)],
)
export type OnlineThemeRow = typeof onlineThemes.$inferSelect
// ==== end C7 ===================================================================================

/**
 * A written quote issued before anyone subscribes (QTE-001 to QTE-003, spec 15.65).
 *
 * Not an invoice: it charges nothing, starts nothing, and expires on the day it states. `lines` is
 * the priced document as JSON, and `total_minor` is stored beside it so a list states a total
 * without parsing the document. `accepted_on` is the day the quote was accepted, and acceptance is
 * the whole of what it records: no invoice is written and no subscription starts here.
 */
export const billingQuotes = table(
  'billing_quotes',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    number: text('number').notNull(),
    plan: text('plan').notNull(),
    seats: integer('seats').notNull(),
    period: text('period').notNull(),
    currency: text('currency').notNull(),
    lines: text('lines').notNull(),
    totalMinor: integer('total_minor').notNull(),
    issuedOn: text('issued_on').notNull(),
    expiresOn: text('expires_on').notNull(),
    acceptedOn: text('accepted_on'),
    issuedBy: text('issued_by').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('billing_quotes_number_idx').on(t.workspaceId, t.number),
    index('billing_quotes_workspace_idx').on(t.workspaceId, t.issuedOn),
  ],
)
