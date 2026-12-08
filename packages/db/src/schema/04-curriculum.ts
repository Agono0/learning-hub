/** Split from schema.ts — 
/**
 * A staff seat that names the courses it covers (#7580).
 *
 * `courses.staff` says what a person may do, never which course they may do it on, and before this
 * table `courseRoleOf` read that capability as a licence on every course in the install. A row here
 * is the missing half: the grant names one course, and the role helpers ask it instead.
 *
 * `revoked_at` rather than a delete, for the same reason the teaching roster keeps its leavers: a
 * grant is part of who could change a course's marks, and a row that vanishes cannot answer that.
 */
export const courseStaffGrants = table(
  'course_staff_grants',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    /** The account the grant covers. */
    actorId: text('actor_id').notNull(),
    grantedBy: text('granted_by').notNull(),
    grantedAt: integer('granted_at').notNull(),
    revokedAt: integer('revoked_at'),
    revokedBy: text('revoked_by'),
  },
  (t) => [
    // One live grant per person per course; a re-grant after a revoke is a new row's worth of
    // history, so the uniqueness is enforced by the repo on the live rows rather than here.
    index('course_staff_grants_course_idx').on(t.courseId, t.revokedAt),
    index('course_staff_grants_actor_idx').on(t.actorId),
  ],
)
export type CourseStaffGrantRow = typeof courseStaffGrants.$inferSelect

// ─── Curriculum ───────────────────────────────────────────────────────────── */

import { sql } from 'drizzle-orm'
import {
  sqliteTable as table,
  index,
  integer,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { notes } from './01-content'
import type { LhcfCourse, LhcfLesson } from '@learning-hub/core/curriculum'

// ─── Curriculum ─────────────────────────────────────────────────────────────

/** Catalog groups of courses (e.g. "Data"); `slug` makes imports idempotent. */
export const tracks = table(
  'tracks',
  {
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    id: integer('id').primaryKey({ autoIncrement: true }),
    slug: text('slug'), // LHCF track key (slugified track name); null for legacy rows
    title: text('title').notNull(),
    description: text('description'),
    emoji: text('emoji').default('🎯'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('tracks_slug_idx').on(t.slug)],
)

/** Curriculum tree: courses group units inside a track. */
export const courses = table(
  'courses',
  {
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    id: integer('id').primaryKey({ autoIncrement: true }),
    trackId: integer('track_id')
      .notNull()
      .references(() => tracks.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description'),
    order: integer('order').notNull().default(0),
    // ── LHCF (null for legacy / hand-built courses) ──
    slug: text('slug'), // upsert key: re-importing the same slug updates in place
    subtitle: text('subtitle'),
    emoji: text('emoji'),
    level: text('level'), // beginner|intermediate|advanced
    language: text('language'),
    estHours: real('est_hours'),
    /** The full validated LHCF document — exact export + fields without columns. */
    spec: text('spec', { mode: 'json' }).$type<LhcfCourse>(),
    /** Deck holding this course's exercise cards. */
    deckId: integer('deck_id'),
    /** Who may enrol: open, by invite or by teacher approval (LMS-083). */
    enrollmentMode: text('enrollment_mode')
      .$type<'open' | 'invite' | 'approval'>()
      .notNull()
      .default('open'),
    /** The course's own end date, named when an extension would pass it (LMS-168 rule 7). */
    endsAt:
      integer(
        'ends_at',
      ) /** Retiring is a state change with a reason and a date; the row stays (LMS-176). */,
    retiredAt: integer('retired_at'),
    retiredReason: text('retired_reason'),
    retiredBy: text('retired_by'),
    /**
     * The verified account that created the course (REL-1908). NULL means unowned and unresolved,
     * never 'nobody': every course made before this column has NULL, and nothing guesses one.
     */
    ownerActorId: text('owner_actor_id'),
    /** The course this one was copied from, so a repeated run is visible (LMS-177). */
    copiedFromId: integer('copied_from_id'),

    /** A course is listed and enrolable only once published; null means draft. */
    publishedAt: integer('published_at'),
    /** Archived after enrolment: progress stays readable, new lessons do not open. */
    archivedAt: integer('archived_at'),
    /** The course's late policy, stated on every assignment page before any deadline (LMS-094). */
    latePolicyKind: text('late_policy_kind')
      .$type<'none' | 'deduct_per_day' | 'cutoff' | 'feedback_only'>()
      .notNull()
      .default('none'),
    lateDeductionPerDay: integer('late_deduction_per_day'),
    lateCutoffAt: integer('late_cutoff_at'),
    lateRounding: text('late_rounding')
      .$type<'round' | 'floor' | 'ceil'>()
      .notNull()
      .default('round'),
    /**
     * The teaching system this course teaches with (`packages/core/src/teaching-systems`).
     * Null = the app's own queue, which is what every course did before that layer existed.
     */
    teachingSystem: text('teaching_system'),
    /** The course's own field overrides on top of its system, validated by `mergeTeachingConfig`. */
    teachingConfig: text('teaching_config', { mode: 'json' }).$type<Record<string, unknown>>(),
    updatedAt: text('updated_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('courses_track_idx').on(t.trackId),
    uniqueIndex('courses_slug_idx').on(t.slug),
    index('courses_owner_idx').on(t.ownerActorId),
  ],
)

/**
 * One learner's teaching adaptations in one course (spec: the teaching-systems layer).
 *
 * The same record holds both halves of an adaptation, because a settings page with two places that
 * change the same thing is how a setting ends up looking wired when it is not:
 *
 *   teaching      the field patch applied above the course's own choice (`TeachingConfigPatch`)
 *   presentation  what the session shows rather than does: compact mode, the warm-up phase
 *
 * A row is the learner's own: written by the learner for themselves, never by a course owner on
 * their behalf, and never read into a course view. Deleting it returns them to the course default.
 */
export const courseTeachingAdaptations = table(
  'course_teaching_adaptations',
  {
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    /** `{ teaching: TeachingConfigPatch, presentation: {...} }` — validated on write, never trusted. */
    adaptations: text('adaptations', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    /** The profile that produced it, for the learner's own "why" line. Never a diagnosis. */
    label: text('label'),
    updatedAt: text('updated_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('course_teaching_adaptations_user_idx').on(t.courseId, t.userId)],
)

/** Curriculum tree: units group lessons inside a course. */
export const units = table(
  'units',
  {
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    order: integer('order').notNull().default(0),
    slug: text('slug'), // LHCF module slug (unique within its course)
    description: text('description'),
  },
  (t) => [index('units_course_idx').on(t.courseId)],
)

/** Curriculum leaves: lessons with a measurable Bloom-verb objective. */
export const lessons = table(
  'lessons',
  {
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    id: integer('id').primaryKey({ autoIncrement: true }),
    unitId: integer('unit_id')
      .notNull()
      .references(() => units.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    type: text('type').notNull().default('concept'), // concept|reading|video|exercise|quiz|project|capstone
    objective: text('objective'), // measurable, one Bloom verb
    bloomVerb: text('bloom_verb'),
    content: text('content', { mode: 'json' }).$type<LessonContent>(),
    skillId: integer('skill_id'),
    order: integer('order').notNull().default(0),
    completedAt: text('completed_at'),
    slug: text('slug'), // LHCF lesson slug (unique within its course)
    estMinutes: integer('est_minutes'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('lessons_unit_idx').on(t.unitId)],
)

/**
 * Lesson payload. Legacy lessons only have `body`; LHCF lessons carry their
 * full study material. `cardIds` are the lesson's exercise cards, in order.
 */
export type LessonContent = {
  body: string
  cardIds?: number[]
  quiz?: unknown
} & Partial<
  Pick<
    LhcfLesson,
    'summary' | 'theory' | 'workedExamples' | 'keyTerms' | 'resources' | 'reflection' | 'skills'
  >
>

/** Skill-tree nodes; each gets its own BKT + Elo mastery row. */
export const skills = table(
  'skills',
  {
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    description: text('description'),
    trackId: integer('track_id'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  // One catalog per workspace, and the install's own rows keyed as they were: a unique index over a
  // nullable column does not constrain two NULLs, so each shape that may hold a NULL needs its own
  // partial index. Until 782 the key was unique on the name alone, which made a second workspace's
  // "Fractions" collide with a row it cannot see (#7707).
  (t) => [
    uniqueIndex('skills_name_idx')
      .on(t.name)
      .where(sql`"workspace_id" IS NULL`),
    uniqueIndex('skills_name_scope_uq')
      .on(t.workspaceId, t.name)
      .where(sql`"workspace_id" IS NOT NULL`),
  ],
)

/** prerequisite DAG: `from` must be mastered before `to` unlocks */
export const skillEdges = table(
  'skill_edges',
  {
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    id: integer('id').primaryKey({ autoIncrement: true }),
    fromSkillId: integer('from_skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    toSkillId: integer('to_skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
  },
  // The same split for the edges, and it matters for the same reason: an edge belongs to the workspace
  // that owns the two skills it joins, and two workspaces holding the same pair are not a conflict.
  (t) => [
    uniqueIndex('skill_edges_pair_idx')
      .on(t.fromSkillId, t.toSkillId)
      .where(sql`"workspace_id" IS NULL`),
    uniqueIndex('skill_edges_pair_scope_uq')
      .on(t.workspaceId, t.fromSkillId, t.toSkillId)
      .where(sql`"workspace_id" IS NOT NULL`),
  ],
)

/** Per-skill mastery state: BKT pKnown, attempt stats and puzzle-Elo. */
export const mastery = table(
  'mastery',
  {
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    /**
     * Whose mastery this row is (#7072). Null is the row that predates the column: one blended value
     * for the whole install, or for the workspace once `workspace_id` was filled. The contract step
     * makes it required, and what happens to the blended rows is the data owner's decision, so
     * nothing here guesses at an owner.
     *
     * The same identity as `revlog.actor_id` (migration 778, #6794): one person, named for what the
     * row says about them. A join between the two is a join on one identity, not on two.
     */
    learnerId: text('learner_id'),
    id: integer('id').primaryKey({ autoIncrement: true }),
    skillId: integer('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    pKnown: real('p_known').notNull().default(0.1), // BKT
    attempts: integer('attempts').notNull().default(0),
    correct: integer('correct').notNull().default(0),
    elo: real('elo').notNull().default(1000), // puzzle-Elo ladder
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  // One row per skill, per workspace, per learner, with a key of its own for each of the four
  // combinations the expand allows: a unique index over a nullable column does not constrain two
  // NULLs, so every shape that may hold NULLs needs its own partial index. The same shape the focus
  // allowlist uses (08-addiction-helper.ts:87-91).
  //
  // The two keys that carry no learner cover the rows that predate the learner column, which are one
  // blended value each: 774 added them for the workspace split (#7072), and 780 narrows them to the
  // rows that still have no learner and adds the two that name one. Until the contract step those
  // blended rows keep exactly the meaning they have today.
  (t) => [
    uniqueIndex('mastery_skill_install_uq')
      .on(t.skillId)
      .where(sql`"workspace_id" IS NULL AND "learner_id" IS NULL`),
    uniqueIndex('mastery_skill_scope_uq')
      .on(t.workspaceId, t.skillId)
      .where(sql`"workspace_id" IS NOT NULL AND "learner_id" IS NULL`),
    uniqueIndex('mastery_learner_install_uq')
      .on(t.learnerId, t.skillId)
      .where(sql`"workspace_id" IS NULL AND "learner_id" IS NOT NULL`),
    uniqueIndex('mastery_learner_scope_uq')
      .on(t.workspaceId, t.learnerId, t.skillId)
      .where(sql`"workspace_id" IS NOT NULL AND "learner_id" IS NOT NULL`),
  ],
)

/**
 * The reminder cadence a learner tuned for one exam date (spec 24.13 ARE-158,
 * 24.53 ARE-426). No row means the default cadence (7 and 1 days plus the
 * same-day morning); a stored row is the whole cadence and overrides the
 * default, never the other way (ARE-426 rule 5).
 */
export const examDateReminderSettings = table('exam_date_reminder_settings', {
  /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
  workspaceId: text('workspace_id'),
  examDateId: integer('exam_date_id').primaryKey(),
  /** Days-before milestones the learner picked, JSON number array. */
  milestones: text('milestones', { mode: 'json' }).$type<number[]>().notNull(),
  /** The same-day morning reminder switch. */
  morningOf: integer('morning_of', { mode: 'boolean' }).notNull().default(true),
  /** Wall clock the reminders fire at, HH:MM in the date's zone. */
  morningTime: text('morning_time').notNull().default('08:00'),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/**
 * One pending or settled exam reminder (spec 24.13 ARE-158). A row is the
 * schedule the learner can read ("what will fire and when"); the state moves
 * pending -> delivered or pending -> suppressed and never back, so a milestone
 * fires once per exam (ARE-158 acceptance). `exam_date_id` is a soft reference,
 * like `exam_dates.profile_id`: a deleted date's rows are removed by the
 * reconcile, not by a cascade.
 */
export const examDateReminders = table(
  'exam_date_reminders',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    examDateId: integer('exam_date_id').notNull(),
    /** Stable id of the instance within the date: `milestone-7` or `morning-of`. */
    reminderKey: text('reminder_key').notNull(),
    kind: text('kind').$type<'milestone' | 'morning_of'>().notNull(),
    /** Days before the exam a milestone fires; 0 for the morning-of. */
    daysBefore: integer('days_before').notNull(),
    /** The instant it fires, ISO. Moves when the date or the cadence moves. */
    dueAt: text('due_at').notNull(),
    /** Days left when it fires, for the banner (ARE-158 rule 2). */
    daysLeft: integer('days_left').notNull(),
    /** The exam's own clock on the day, for the morning-of notice (ARE-426 rule 2). */
    examTime: text('exam_time'),
    state: text('state')
      .$type<'pending' | 'delivered' | 'suppressed'>()
      .notNull()
      .default('pending'),
    /** The delivery decision that settled it, once settled. */
    decision: text('decision'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('exam_date_reminders_key_idx').on(t.examDateId, t.reminderKey),
    index('exam_date_reminders_state_due_idx').on(t.state, t.dueAt),
  ],
)

/** Countdown anchors that drive exam-day / cram planning. */
export const examDates = table(
  'exam_dates',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id'),
    title: text('title').notNull(),
    date: text('date').notNull(), // ISO date
    // spec 24/06 ARE-080: the columns below are additive; pre-24/06 rows read as
    // an untimed, unzoned, unlinked date.
    /** Start clock, HH:MM in `zoneId`; null for an all-day date. */
    time: text('time'),
    /** IANA zone the date is read in; null follows the reader's zone. */
    zoneId: text('zone_id'),
    /** The exam profile this date sits for (ARE-080 rule 2). */
    profileId: integer('profile_id'),
    /** Workspace that shared this date; members see it read-only (ARE-080 rule 3). */
    workspaceId: text('workspace_id'),
    notes: text('notes').notNull().default(''),
    /** Relative weight when one plan splits capacity across exams (ARE-082 rule 3). */
    weight: integer('weight').notNull().default(1),
    /** Set when the date passed and the row moved to history (ARE-082 rule 4). */
    archivedAt: text('archived_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('exam_dates_archived_idx').on(t.archivedAt),
    index('exam_dates_profile_idx').on(t.profileId),
  ],
)

/**
 * Per-lesson study progress (Coursera-style "in progress / completed"), one row per learner per lesson.
 * `lessons.completedAt` is kept in sync for older readers (quests, achievements).
 */
export const lessonProgress = table(
  'lesson_progress',
  {
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    id: integer('id').primaryKey({ autoIncrement: true }),
    /**
     * The learner this progress belongs to. Nullable only for rows written before migration 503 that
     * could not be attributed: a lesson belongs to a course, many learners enrol on a course, so an
     * unattributed row cannot be assigned to any of them without inventing an owner. Learner-scoped
     * reads never see a null row; user_id becomes NOT NULL once the unattributed rows are drained.
     */
    userId: text('user_id'),
    lessonId: integer('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    status: text('status').$type<'in_progress' | 'completed'>().notNull().default('in_progress'),
    startedAt: text('started_at').notNull(),
    completedAt: text('completed_at'),
    timeSpentSec: integer('time_spent_sec').notNull().default(0),
    /** Exercises answered in this lesson (all attempts) and how many fully correct. */
    attempts: integer('attempts').notNull().default(0),
    correct: integer('correct').notNull().default(0),
    /** Latest self-explanation answers (reflection prompts), in order. */
    reflections: text('reflections', { mode: 'json' }).$type<string[]>(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    index('lesson_progress_lesson_idx').on(t.lessonId),
    uniqueIndex('lesson_progress_user_lesson_idx').on(t.userId, t.lessonId),
  ],
)

/** Hyperskill-style project stages of an LHCF course (one row per stage). */
export const courseProjectStages = table(
  'course_project_stages',
  {
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    projectSlug: text('project_slug').notNull(),
    projectTitle: text('project_title').notNull(),
    stageSlug: text('stage_slug').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    checklist: text('checklist', { mode: 'json' }).$type<string[]>().notNull().default([]),
    /** Ticked checklist items (parallel to `checklist`). */
    checked: text('checked', { mode: 'json' }).$type<boolean[]>().notNull().default([]),
    order: integer('order').notNull().default(0),
    completedAt: text('completed_at'),
  },
  (t) => [
    index('course_project_stages_course_idx').on(t.courseId),
    uniqueIndex('course_project_stages_key_idx').on(t.courseId, t.projectSlug, t.stageSlug),
  ],
)

/**
 * One learner's tick state on a project stage (#7072, per-learner stage progress).
 *
 * The stage row is course content: `curriculum.ts` rewrites it from the course file on every import,
 * reconciling by `projectSlug/stageSlug` and deleting the ids that are no longer live. The ticks are
 * not content, they are one person's work, so they live here keyed on the stage and the learner, the
 * way `lesson_progress` keeps a lesson's completion off the `lessons` row.
 *
 * `learner_id` is NOT NULL because this table is new: there is no row written before the column to
 * attribute, and a nullable learner here would be a blended row waiting to be written.
 *
 * `course_project_stages.checked` and `.completed_at` stop being written and stay for the readers
 * that predate this table; the reads that decide anything for a learner use this row.
 */
export const courseProjectStageProgress = table(
  'course_project_stage_progress',
  {
    /** The workspace that owns this row: the stage's own, taken from the write scope. */
    workspaceId: text('workspace_id'),
    id: integer('id').primaryKey({ autoIncrement: true }),
    stageId: integer('stage_id')
      .notNull()
      .references(() => courseProjectStages.id, { onDelete: 'cascade' }),
    /** The learner whose ticks these are. */
    learnerId: text('learner_id').notNull(),
    /** Ticked checklist items, parallel to the stage's `checklist`. */
    checked: text('checked', { mode: 'json' }).$type<boolean[]>().notNull().default([]),
    /** When the learner completed the stage, or null while it is unfinished. */
    completedAt: text('completed_at'),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  // One row per learner per stage: a stage's ticks are one person's, and a second row for the same
  // pair would be a second answer to the same question.
  (t) => [uniqueIndex('course_project_stage_progress_learner_uq').on(t.stageId, t.learnerId)],
)

/** Final-exam attempts of an LHCF course (append-only). */
export const courseExamAttempts = table(
  'course_exam_attempts',
  {
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    /** 0..1 fraction of points earned. */
    score: real('score').notNull(),
    /**
     * The result against the mark in force when the attempt was sat, or null when the course states
     * no pass mark: LMS-225 rule 7 says such an attempt shows a score only and is never a pass or a
     * fail. Nullable because "no result" is a state the rule requires, and `decidePassed` returns it.
     */
    passed: integer('passed', { mode: 'boolean' }),
    /** Per-question score, in exam order. */
    results: text('results', { mode: 'json' }).$type<number[]>().notNull().default([]),
    takenAt: text('taken_at').notNull(),
    /**
     * The learner who sat the attempt. Null on a row written before this column existed: those were
     * recorded under the old one-learner-per-database assumption and cannot be attributed, so a scoped
     * read still shows them and only rows written since are kept to their own learner.
     */
    learnerId: text('learner_id'),
    /**
     * When the learner deleted this attempt (LMS-228), or null. A delete is a mark, not a row removal:
     * the learner has ten seconds to take it back, so the row and its id stay and every read leaves it
     * out. Nothing purges these rows here; a purge is the retention job's business, not a learner's.
     */
    deletedAt: text('deleted_at'),
    /**
     * What the learner answered, per question in exam order (LMS-226 rule 3), or null on a row written
     * before this column existed. The learner's own text: read only with its own attempt's review.
     */
    answers: text('answers', { mode: 'json' }).$type<unknown[]>(),
    /** The bank and version this attempt was graded against, when the exam drew from one (LMS-210). */
    bankId: integer('bank_id'),
    bankVersion: integer('bank_version'),
  },
  (t) => [index('course_exam_attempts_course_idx').on(t.courseId)],
)

/**
 * A bank of exam questions that more than one course can draw from (LMS-210). The bank belongs to
 * the author who created it, holds items with their own stable keys, and moves a version forward on
 * every edit. A course references the bank through a pin, never a copy: it reads the items as they
 * were at the version it pinned, so a later edit does not reach it until the author accepts it.
 */
export const questionBanks = table(
  'question_banks',
  {
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** The author who owns the bank. Sharing it with another author is an explicit act (rule 7). */
    ownerId: text('owner_id').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    /** The newest version; every item edit, addition and removal moves it forward by one. */
    version: integer('version').notNull().default(1),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [index('question_banks_owner_idx').on(t.ownerId)],
)

/** One question in a bank. `key` is stable for the life of the bank; a pin refers to it. */
export const questionBankItems = table(
  'question_bank_items',
  {
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    id: integer('id').primaryKey({ autoIncrement: true }),
    bankId: integer('bank_id')
      .notNull()
      .references(() => questionBanks.id, { onDelete: 'cascade' }),
    key: text('item_key').notNull(),
    /** The exercise itself, in the practice schema (mcq, true_false, numeric, free text…). */
    exercise: text('exercise', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    position: integer('position').notNull().default(0),
    /** The bank version this item's current wording and answer arrived at (rule 6). */
    version: integer('version').notNull().default(1),
    /** Set when the author removed it. A removed item is archived, never deleted (rule 5). */
    archivedAt: integer('archived_at'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [uniqueIndex('question_bank_items_key_idx').on(t.bankId, t.key)],
)

/** The bank as it stood at one version: what a course pinned, frozen (rule 4). */
export const questionBankVersions = table(
  'question_bank_versions',
  {
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    id: integer('id').primaryKey({ autoIncrement: true }),
    bankId: integer('bank_id')
      .notNull()
      .references(() => questionBanks.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    /** `[{ key, exercise, position }]` in bank order, archived items left out. */
    snapshot: text('snapshot', { mode: 'json' })
      .$type<{ key: string; exercise: Record<string, unknown>; position: number }[]>()
      .notNull(),
    /** What changed, in the author's words ("answer fixed", "item removed"). */
    note: text('note'),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [uniqueIndex('question_bank_versions_idx').on(t.bankId, t.version)],
)

/** The version of a bank one course reads from. One bank per course; no row means no bank. */
export const courseQuestionBankPins = table('course_question_bank_pins', {
  /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
  workspaceId: text('workspace_id'),
  courseId: integer('course_id')
    .primaryKey()
    .references(() => courses.id, { onDelete: 'cascade' }),
  bankId: integer('bank_id')
    .notNull()
    .references(() => questionBanks.id, { onDelete: 'restrict' }),
  pinnedVersion: integer('pinned_version').notNull(),
  pinnedAt: integer('pinned_at').notNull(),
  pinnedBy: text('pinned_by').notNull(),
})

/** Issued course certificates (one per course; re-issue keeps the code). */
export const certificates = table(
  'certificates',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    /** Short human-checkable code printed on the certificate. */
    code: text('code').notNull(),
    issuedAt: text('issued_at').notNull(),
    /** What was achieved at issue time (title, hours, exam score…). */
    snapshot: text('snapshot', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    /** 'issued' or 'revoked'. Expiry is read from `expiresAt`, never stored as a state. */
    state: text('state').$type<'issued' | 'revoked'>().notNull().default('issued'),
    revokedAt: text('revoked_at'),
    /** Internal only: never part of what a code check returns (LMS-132 rule 3). */
    revokeReason: text('revoke_reason'),
    revokeNote: text('revoke_note'),
    revokedBy: text('revoked_by'),
    reissuedAt: text('reissued_at'),
    /** Fixed at issue from the course's validity period; null means it does not expire. */
    expiresAt: text('expires_at'),
    /** A name the holder chose to show; null means the check hides it. Never an identity. */
    holderName: text('holder_name'),
    /**
     * The learner this certificate is for (22.9 REL-1003). Plain text with no foreign key, the same
     * shape `enrollments.user_id` and `lesson_progress.user_id` use; `default` is the one learner of a
     * single-learner database, which is also what every row that existed before this column carries.
     */
    userId: text('user_id').notNull().default('default'),
  },
  (t) => [
    uniqueIndex('certificates_course_user_idx').on(t.courseId, t.userId),
    uniqueIndex('certificates_code_idx').on(t.code),
  ],
)

/** The optional validity period a course states for its certificate, in months (LMS-134). */
export const courseCertificateValidity = table('course_certificate_validity', {
  /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
  workspaceId: text('workspace_id'),
  courseId: integer('course_id')
    .primaryKey()
    .references(() => courses.id, { onDelete: 'cascade' }),
  months: integer('months').notNull(),
  updatedAt: integer('updated_at').notNull(),
  updatedBy: text('updated_by').notNull(),
})

/** Earlier issues of a certificate: a re-issue keeps the code, a re-certification retires it. */
export const certificateHistory = table(
  'certificate_history',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    certificateId: integer('certificate_id')
      .notNull()
      .references(() => certificates.id, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    issuedAt: text('issued_at').notNull(),
    expiresAt: text('expires_at'),
    snapshotJson: text('snapshot_json').notNull(),
    reason: text('reason').$type<'reissued' | 'recertified'>().notNull(),
    recordedAt: integer('recorded_at').notNull(),
  },
  (t) => [
    index('certificate_history_cert_idx').on(t.certificateId, t.recordedAt),
    index('certificate_history_code_idx').on(t.code),
  ],
)

/** Concrete projects with milestones, optionally promoted from ideas. */
export const projects = table(
  'projects',
  {
    /** MIG-002 expand (#7074): the workspace that owns this row; null until the contract step. */
    workspaceId: text('workspace_id'),
    id: integer('id').primaryKey({ autoIncrement: true }),
    title: text('title').notNull(),
    description: text('description'),
    ideaId: integer('idea_id'), // promoted from the idea system
    trackId: integer('track_id'),
    status: text('status').notNull().default('active'), // active|done|dropped
    dueDate: text('due_date'),
    milestones: text('milestones', { mode: 'json' })
      .$type<{ label: string; done: boolean }[]>()
      .notNull()
      .default([]),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('projects_idea_idx').on(t.ideaId)],
)
