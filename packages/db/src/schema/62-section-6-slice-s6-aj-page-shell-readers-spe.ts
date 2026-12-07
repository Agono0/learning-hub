/** Split from schema.ts — // ─── Section 6 slice S6-AJ: page shell readers (spec 04.44, 05.17, 05.34, 05 KNW-510) ───────── */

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
import { courses, lessons } from './04-curriculum'

// ─── Section 6 slice S6-AJ: page shell readers (spec 04.44, 05.17, 05.34, 05 KNW-510) ─────────

/**
 * The last check of one external address in one workspace (KNW-510). Keyed by the normalized
 * address, so two spellings of one link share the 14 day recheck window. The state is the closed
 * list in core `links/external-check.ts`; the final address is kept so a cross-host redirect can be
 * flagged without a second fetch.
 */
export const externalLinkChecks = table(
  'external_link_checks',
  {
    workspaceId: text('workspace_id').notNull(),
    url: text('url').notNull(),
    host: text('host').notNull(),
    state: text('state').notNull(),
    finalUrl: text('final_url'),
    checkedAt: integer('checked_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.url] }),
    index('external_link_checks_host_idx').on(t.workspaceId, t.host, t.checkedAt),
  ],
)

/**
 * One person's home preferences in one workspace (PGS-550, PGS-551): the section layout they
 * arranged, their landing choice and the workspace notes they dismissed. Per person, so a shared
 * workspace never forces one member's home on another.
 */
export const homePrefs = table(
  'home_prefs',
  {
    workspaceId: text('workspace_id').notNull(),
    actorId: text('actor_id').notNull(),
    layout: text('layout', { mode: 'json' }).$type<unknown>().notNull().default([]),
    landing: text('landing', { mode: 'json' }).$type<unknown>().notNull().default({}),
    dismissedNoteIds: text('dismissed_note_ids', { mode: 'json' })
      .$type<readonly string[]>()
      .notNull()
      .default([]),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.actorId] })],
)

/**
 * The one workspace note an admin pins on every member's home (PGS-553). One row per workspace: a
 * new note replaces the old one, and its new id shows it again to people who dismissed the last.
 */
export const workspaceHomeNotes = table('workspace_home_notes', {
  workspaceId: text('workspace_id').primaryKey(),
  id: text('id').notNull(),
  text: text('text').notNull(),
  link: text('link'),
  authorId: text('author_id').notNull(),
  createdAt: integer('created_at').notNull(),
  expiresAt: integer('expires_at'),
  showToGuests: integer('show_to_guests', { mode: 'boolean' }).notNull().default(false),
})

/**
 * The workspace's human readable id format and its never-reused counter (KNW-480). The counter
 * only moves forward, so a purged page's number is never handed out again (rule 6).
 */
export const workspaceHumanIds = table('workspace_human_ids', {
  workspaceId: text('workspace_id').primaryKey(),
  /** Null until the workspace picks a format; pages keep ULID-only ids till then. */
  format: text('format', { mode: 'json' }).$type<
    { kind: 'prefix'; prefix: string } | { kind: 'timestamp' }
  >(),
  counter: integer('counter').notNull().default(0),
  updatedAt: integer('updated_at').notNull(),
})

/**
 * The plan history (PLN-186): one row per kept entry. Created by migration 553; declared here so the
 * backup and restore whitelist covers it (a table the schema does not know is left out of a backup).
 */
export const planHistory = table(
  'plan_history',
  {
    seq: integer('seq').primaryKey().notNull(),
    day: text('day').notNull(),
    kind: text('kind').notNull(),
    summary: text('summary').notNull(),
    counts: text('counts').notNull(),
    linkDay: text('link_day').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('plan_history_day_idx').on(t.day)],
)

/**
 * Reminder catch-up dismissals (RMD-005). Created by migration 566; declared here so the backup
 * envelope lists it. Device-local like the sync skip list: a read marker on the device that showed the group.
 */
export const reminderCatchupAcks = table(
  'reminder_catchup_acks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    reminderKey: text('reminder_key').notNull(),
    dueAt: text('due_at').notNull(),
    acknowledgedAt: text('acknowledged_at').notNull(),
  },
  (t) => [
    uniqueIndex('reminder_catchup_acks_key_idx').on(t.reminderKey, t.dueAt),
    index('reminder_catchup_acks_ack_idx').on(t.acknowledgedAt),
  ],
)
/**
 * The text layer of a page, native or recognized (spec 18/15 TLR-003; migration 701).
 *
 * One row per revision, so a re-run keeps the layer a highlight was anchored in. `boxes_json` holds
 * word boxes in unrotated page space, which is why a rotation or a crop never rewrites them
 * (TLR-003 rule 2). `stale_at_ms` is set when the page changed under the layer (TLR-008). A page id
 * is the reader's page identifier, which is a string in the document's own page list.
 */
export const pageTextLayers = table(
  'page_text_layers',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    pageId: text('page_id').notNull(),
    kind: text('kind').notNull(),
    text: text('text').notNull(),
    boxesJson: text('boxes_json', { mode: 'json' }).$type<unknown[]>().notNull(),
    revision: integer('revision').notNull().default(0),
    staleAtMs: integer('stale_at_ms'),
    modelVersion: text('model_version'),
    confidence: real('confidence'),
    rtl: integer('rtl').notNull().default(0),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    index('page_text_layers_page_idx').on(t.pageId),
    index('page_text_layers_stale_idx').on(t.staleAtMs),
  ],
)
export type PageTextLayerRow = typeof pageTextLayers.$inferSelect
// ==== T2: import batches (spec 19.08; plan sharing is section 6's S6-J, above) ===================
/**
 * One task import (19.08, PLN-174). `createdIdsJson` and `filledIdsJson` are what an undo acts on, so
 * it never has to match on titles; `undoneAt` is set once and kept, so a second undo does nothing.
 */
export const importBatches = table(
  'import_batches',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    /** 'tasks' — the only kind today. */
    kind: text('kind').notNull(),
    rowCount: integer('row_count').notNull(),
    createdIdsJson: text('created_ids_json', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default([]),
    filledIdsJson: text('filled_ids_json', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default([]),
    createdAt: integer('created_at').notNull(),
    undoneAt: integer('undone_at'),
  },
  (t) => [index('import_batches_user_idx').on(t.userId, t.createdAt)],
)
export type ImportBatchRow = typeof importBatches.$inferSelect
// ==== end T2 ===================================================================================
// ==== T713: subject skill graph (spec 05.26 KNW-351, the editor behind core/knowledge-space/skill-graph) ====
/**
 * A subject the person draws a skill graph for. This is the authoring graph, separate from the live
 * `skills` / `skill_edges` tables that drive mastery and unlocking: those have integer ids and no
 * subject, and a drawing someone is still editing must not move what a learner is unlocked for.
 */
export const skillSubjects = table(
  'skill_subjects',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    name: text('name').notNull(),
    /** The name in `normalizePageTarget` form, so two subjects cannot differ only by case or spacing. */
    normalizedName: text('normalized_name').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [uniqueIndex('skill_subjects_user_name_idx').on(t.userId, t.normalizedName)],
)
export type SkillSubjectRow = typeof skillSubjects.$inferSelect

/** A node. The id is text, minted once and never reused, even after the node is deleted (KNW-351). */
export const skillGraphNodes = table(
  'skill_graph_nodes',
  {
    id: text('id').primaryKey(),
    subjectId: text('subject_id')
      .notNull()
      .references(() => skillSubjects.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    /** Normalized title, unique within a subject. `checkNode` decides; the index is the backstop. */
    normalizedTitle: text('normalized_title').notNull(),
    description: text('description'),
    teachesJson: text('teaches_json', { mode: 'json' })
      .$type<{ kind: 'page' | 'card' | 'source'; id: string }[]>()
      .notNull()
      .default([]),
    testsJson: text('tests_json', { mode: 'json' })
      .$type<{ kind: 'page' | 'card' | 'source'; id: string }[]>()
      .notNull()
      .default([]),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [
    uniqueIndex('skill_graph_nodes_title_idx').on(t.subjectId, t.normalizedTitle),
    index('skill_graph_nodes_subject_idx').on(t.subjectId),
  ],
)
export type SkillGraphNodeRow = typeof skillGraphNodes.$inferSelect

/** A directed pair: `fromNodeId` is needed before `toNodeId`. Redundant edges are flagged on read, not stored. */
export const skillGraphEdges = table(
  'skill_graph_edges',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    subjectId: text('subject_id')
      .notNull()
      .references(() => skillSubjects.id, { onDelete: 'cascade' }),
    fromNodeId: text('from_node_id')
      .notNull()
      .references(() => skillGraphNodes.id, { onDelete: 'cascade' }),
    toNodeId: text('to_node_id')
      .notNull()
      .references(() => skillGraphNodes.id, { onDelete: 'cascade' }),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('skill_graph_edges_pair_idx').on(t.subjectId, t.fromNodeId, t.toNodeId),
    index('skill_graph_edges_subject_idx').on(t.subjectId),
  ],
)
export type SkillGraphEdgeRow = typeof skillGraphEdges.$inferSelect
// ==== end T713 ==================================================================================

// ==== LMS: course discussion (spec 20.9, LMS-100 to LMS-103) ==================================
/**
 * A question on a lesson (LMS-100). The rules are `packages/core/src/discussion/questions.ts`; this
 * table is what they decide. `lessonId` is required because a question is always shown with its
 * lesson, and `blockId` is the optional place inside it. `anonymous` hides the author from other
 * learners and never from the course's teachers, so the row always keeps `authorId`: the hiding is
 * a read rule (`view()`), not a missing column. A removed question keeps its row with an empty body
 * and `removedAt`, so the thread shows the line the author left and no text.
 */
export const courseQuestions = table(
  'course_questions',
  {
    id: text('id').primaryKey(),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    lessonId: integer('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    /** The block inside the lesson the question points at, when it points at one. */
    blockId: text('block_id'),
    authorId: text('author_id').notNull(),
    body: text('body').notNull(),
    anonymous: integer('anonymous', { mode: 'boolean' }).notNull().default(false),
    createdAt: integer('created_at').notNull(),
    editedAt: integer('edited_at'),
    removedAt: integer('removed_at'),
  },
  (t) => [
    index('course_questions_lesson_idx').on(t.lessonId, t.createdAt),
    index('course_questions_course_idx').on(t.courseId, t.createdAt),
    index('course_questions_author_idx').on(t.authorId),
  ],
)
export type CourseQuestionRow = typeof courseQuestions.$inferSelect

/**
 * An answer to a question (LMS-101). `teacherAnswer` is written from the author's role at the course
 * on the server and is never taken from a request, so the label cannot be claimed. Exactly one
 * answer per question is accepted: that is a partial unique index rather than a column the code
 * trusts, because two accepted answers is the state the rules say can never exist.
 */
export const courseAnswers = table(
  'course_answers',
  {
    id: text('id').primaryKey(),
    questionId: text('question_id')
      .notNull()
      .references(() => courseQuestions.id, { onDelete: 'cascade' }),
    authorId: text('author_id').notNull(),
    body: text('body').notNull(),
    teacherAnswer: integer('teacher_answer', { mode: 'boolean' }).notNull().default(false),
    accepted: integer('accepted', { mode: 'boolean' }).notNull().default(false),
    createdAt: integer('created_at').notNull(),
    editedAt: integer('edited_at'),
    removedAt: integer('removed_at'),
  },
  (t) => [
    index('course_answers_question_idx').on(t.questionId, t.createdAt),
    // One accepted answer per question: accepting another moves the mark in the same transaction.
    uniqueIndex('course_answers_one_accepted_uq')
      .on(t.questionId)
      .where(sql`"accepted" = 1`),
  ],
)
export type CourseAnswerRow = typeof courseAnswers.$inferSelect

/**
 * One removal (LMS-103). It carries the actor, the item, the reason and the time and no content at
 * all: a record that kept the body would leak what it was written to put away. One row per item,
 * because a second removal of the same item is the same decision.
 */
export const discussionRemovals = table(
  'discussion_removals',
  {
    id: text('id').primaryKey(),
    itemId: text('item_id').notNull(),
    itemKind: text('item_kind').$type<'question' | 'answer'>().notNull(),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    reason: text('reason')
      .$type<'off-topic' | 'harassment' | 'quiz-answers' | 'personal-data' | 'other'>()
      .notNull(),
    actorId: text('actor_id').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('discussion_removals_item_uq').on(t.itemId, t.itemKind),
    index('discussion_removals_course_idx').on(t.courseId, t.createdAt),
  ],
)
export type DiscussionRemovalRow = typeof discussionRemovals.$inferSelect

/** One appeal against one removal (LMS-103 rule 4): the author asks the publisher once, in 14 days. */
export const discussionAppeals = table(
  'discussion_appeals',
  {
    id: text('id').primaryKey(),
    removalId: text('removal_id')
      .notNull()
      .references(() => discussionRemovals.id, { onDelete: 'cascade' }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    appellantId: text('appellant_id').notNull(),
    askedAt: integer('asked_at').notNull(),
    state: text('state').$type<'asked' | 'answered'>().notNull().default('asked'),
    decidedAt: integer('decided_at'),
    decidedBy: text('decided_by'),
  },
  (t) => [
    // One appeal per removal, enforced rather than counted: the rule is "once", not "once so far".
    uniqueIndex('discussion_appeals_removal_uq').on(t.removalId),
    index('discussion_appeals_course_idx').on(t.courseId, t.askedAt),
  ],
)
export type DiscussionAppealRow = typeof discussionAppeals.$inferSelect

/**
 * A learner's report of an item (LMS-103 rule 8). It goes to the course's teachers, so the row
 * carries the course and the reporter and nothing about the app's moderators. One reporter may
 * report an item once; a second report of the same item by the same person adds nothing.
 */
export const discussionReports = table(
  'discussion_reports',
  {
    id: text('id').primaryKey(),
    itemId: text('item_id').notNull(),
    itemKind: text('item_kind').$type<'question' | 'answer'>().notNull(),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    reporterId: text('reporter_id').notNull(),
    /** The reason code, when the reporter picked one; null means "no reason given". */
    reason: text('reason').$type<
      'off-topic' | 'harassment' | 'quiz-answers' | 'personal-data' | 'other'
    >(),
    createdAt: integer('created_at').notNull(),
    resolvedAt: integer('resolved_at'),
    resolvedBy: text('resolved_by'),
  },
  (t) => [
    uniqueIndex('discussion_reports_reporter_uq').on(t.itemId, t.itemKind, t.reporterId),
    index('discussion_reports_course_idx').on(t.courseId, t.resolvedAt),
  ],
)
export type DiscussionReportRow = typeof discussionReports.$inferSelect
// ==== end LMS =================================================================================
