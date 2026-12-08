/** Split from schema.ts — // ─── Exam system profiles (spec 24/01 ARE-001) ───────────────────────────── */

import { sqliteTable as table, index, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
import type {
  ExamAnswerRecord,
  ExamPaper,
  ExamProfileConfig,
  PaperScore,
} from '@learning-hub/core/exam-profiles'
import type { ExamPassageAtVersion, ExamQuestionAtVersion } from '@learning-hub/core/exam-corpus'
import type { DiacriticsPolicy as ExamDiacriticsPolicy } from '@learning-hub/core/exam-sim/answer-policy'

// ─── Exam system profiles (spec 24/01 ARE-001) ─────────────────────────────

/**
 * One regional exam format as data: sections, timing, mix, scoring and pass
 * rule in `config`. `version` always matches the newest row in
 * `exam_profile_versions`, so an attempt can point at the exact paper it was
 * sat under. Archived, never deleted, while attempts reference it.
 */
export const examProfiles = table(
  'exam_profiles',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The workspace this profile belongs to. Every read and write names it. */
    // Nullable since 816/817: the install's own rows answer null (#8304). A fresh database is
    // built from this file, so the constraint and the default have to be absent here too.
    workspaceId: text('workspace_id'),
    nameEn: text('name_en').notNull(),
    nameAr: text('name_ar').notNull(),
    /** Free text on purpose: a new region never needs a code change. */
    regionTag: text('region_tag').notNull().default('any'),
    language: text('language').$type<'en' | 'ar'>().notNull().default('ar'),
    /** Where the numbers came from; presets say they are placeholders. */
    sourceNote: text('source_note').notNull().default(''),
    config: text('config', { mode: 'json' }).$type<ExamProfileConfig>().notNull(),
    version: integer('version').notNull().default(1),
    origin: text('origin').$type<'user' | 'preset'>().notNull().default('user'),
    presetId: text('preset_id'),
    archivedAt: text('archived_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('exam_profiles_archived_idx').on(t.archivedAt),
    index('exam_profiles_workspace_idx').on(t.workspaceId, t.archivedAt),
  ],
)
export type ExamProfileRow = typeof examProfiles.$inferSelect

/** Append-only snapshots: one row per saved version of a profile (ARE-006). */
export const examProfileVersions = table(
  'exam_profile_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    profileId: integer('profile_id')
      .notNull()
      .references(() => examProfiles.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    config: text('config', { mode: 'json' }).$type<ExamProfileConfig>().notNull(),
    /** FNV-1a of the canonical config, to tell a re-save from a real change. */
    hash: text('hash').notNull(),
    /** The question revisions this version was published with (ARE-210, migration 368). */
    questions: text('questions', { mode: 'json' })
      .$type<readonly ExamQuestionAtVersion[]>()
      .notNull()
      .default([]),
    /** The passages those questions read from, as they stood (ARE-129 rule 4). */
    passages: text('passages', { mode: 'json' })
      .$type<readonly ExamPassageAtVersion[]>()
      .notNull()
      .default([]),
    /** The author's line for this publish; empty is allowed (ARE-210 rule 2). */
    changelog: text('changelog').notNull().default(''),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('exam_profile_versions_profile_version_uq').on(t.profileId, t.version)],
)

/**
 * One sitting of a profile. The paper, the profile config and the section
 * order are stored with the attempt, so a resumed run and a later review see
 * exactly what was asked and how it was scored, whatever the profile says
 * today.
 */
export const examAttempts = table(
  'exam_attempts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The workspace this sitting belongs to, taken from the profile it was opened against. */
    // Nullable since 816/817: the install's own rows answer null (#8304). A fresh database is
    // built from this file, so the constraint and the default have to be absent here too.
    workspaceId: text('workspace_id'),
    profileId: integer('profile_id')
      .notNull()
      .references(() => examProfiles.id),
    /** The profile version this sitting was assembled from. */
    profileVersion: integer('profile_version').notNull(),
    configSnapshot: text('config_snapshot', { mode: 'json' }).$type<ExamProfileConfig>().notNull(),
    paper: text('paper', { mode: 'json' }).$type<ExamPaper>().notNull(),
    answers: text('answers', { mode: 'json' }).$type<ExamAnswerRecord[]>().notNull().default([]),
    status: text('status')
      .$type<'running' | 'submitted' | 'expired'>()
      .notNull()
      .default('running'),
    /** Server-anchored instants (ARE-003 rule 4, ARE-026). */
    startedAt: text('started_at').notNull(),
    endsAt: text('ends_at').notNull(),
    submittedAt: text('submitted_at'),
    /** Grading lifecycle (ARE-040): submitted, grading, graded, grading_failed. */
    gradingState: text('grading_state').notNull().default('submitted'),
    /** When the newest result version was written; null until a run finished. */
    gradedAt: text('graded_at'),
    /** The failure that left the attempt regradeable, for the retry path. */
    gradingError: text('grading_error'),
    /** The diacritics policy the sitting was graded under; null for sittings closed before it was stored. */
    diacriticsPolicy: text('diacritics_policy').$type<ExamDiacriticsPolicy>(),
    score: text('score', { mode: 'json' }).$type<PaperScore | null>(),
    passed: integer('passed', { mode: 'boolean' }),
    bandNameEn: text('band_name_en'),
    bandNameAr: text('band_name_ar'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('exam_attempts_profile_idx').on(t.profileId),
    index('exam_attempts_status_idx').on(t.status),
    index('exam_attempts_workspace_profile_idx').on(t.workspaceId, t.profileId),
    index('exam_attempts_workspace_status_idx').on(t.workspaceId, t.status),
  ],
)
export type ExamAttemptRow = typeof examAttempts.$inferSelect
