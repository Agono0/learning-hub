/** Split from schema.ts — // ─── Human systems ────────────────────────────────────────────────────────── */

import {
  sqliteTable as table,
  index,
  integer,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
// `sql` is the template tag, and it comes from `drizzle-orm`. `drizzle-orm/sqlite-core` exports a
// `sql` NAMESPACE (sqlite-specific helpers), so importing it from there and calling it as a tag
// throws `import_sqlite_core.sql is not a function` while the table definition is evaluated - which
// is at module import, so every process that loads the schema dies before it reads a row.
import { sql } from 'drizzle-orm'
import { tags } from './54-capture-inbox-rules-l6-spec-17-25-rls-001-00'
import type { IdeaLinkType, IdeaStage } from '@learning-hub/core/types'

// ─── Human systems ──────────────────────────────────────────────────────────

export const goals = table('goals', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: text('workspace_id'),
  wish: text('wish').notNull(), // WOOP
  outcome: text('outcome'),
  obstacle: text('obstacle'),
  ifThenPlan: text('if_then_plan'), // "If <obstacle>, then I will <action>"
  // Structured implementation intention (Gollwitzer & Sheeran 2006, d = 0.65):
  ifCondition: text('if_condition'), // "If <situation/cue>" — trigger half, ≤ 200 chars
  thenAction: text('then_action'), // "then <action>" — response half, ≤ 200 chars
  status: text('status').notNull().default('active'),
  progressPct: real('progress_pct').notNull().default(0), // goal-gradient bar
  quoteId: integer('quote_id'),
  dueDate: text('due_date'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Atomic habits: Clear's cue/craving/response/reward loop + stacking anchors. */
export const habits = table('habits', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: text('workspace_id'),
  name: text('name').notNull(),
  cue: text('cue'),
  cueType: text('cue_type'), // time|location|preceding|emotional|people
  craving: text('craving'),
  response: text('response'), // the tiny version (two-minute rule)
  reward: text('reward'),
  anchor: text('anchor'), // habit stacking: "After [existing habit]"
  order: integer('order').notNull().default(0),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** One row per habit per day checked off (unique by habit+date). */
export const habitLogs = table(
  'habit_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    habitId: integer('habit_id')
      .notNull()
      .references(() => habits.id),
    date: text('date').notNull(), // YYYY-MM-DD
    note: text('note'),
    /**
     * Who ticked it (#8244). NULL means the row predates 808, which backfilled nothing here: neither
     * this table nor `habits` carries anything that says whose tick it was, so an existing row is
     * unattributed on purpose rather than attributed by a guess.
     */
    actorId: text('actor_id'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('habit_logs_day_idx').on(t.habitId, t.date)],
)

/**
 * Habit plan (spec 08 file 04): the schedule and settings layered on a
 * habit without touching the original columns. Schedule and target are
 * JSON text validated by the core habit rules before they are saved.
 */
export const habitPlans = table('habit_plans', {
  habitId: integer('habit_id')
    .primaryKey()
    .references(() => habits.id),
  schedule: text('schedule').notNull().default('{"type":"daily"}'),
  target: text('target'),
  pausedFrom: text('paused_from'),
  pausedTo: text('paused_to'),
  reminderMinutes: integer('reminder_minutes'),
  stackAfter: text('stack_after'),
  weekStart: integer('week_start').notNull().default(1),
  lateNight: integer('late_night', { mode: 'boolean' }).notNull().default(false),
  createdOn: text('created_on').notNull(),
  updatedAt: text('updated_at').notNull(),
})

/** Check-ins with a state; one row per habit and local day. */
export const habitEntries = table(
  'habit_entries',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    habitId: integer('habit_id')
      .notNull()
      .references(() => habits.id),
    localDate: text('local_date').notNull(), // YYYY-MM-DD, local
    state: text('state').notNull().default('done'), // done|repaired|skipped
    value: real('value'),
    source: text('source').notNull().default('app'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('habit_entries_day_idx').on(t.habitId, t.localDate)],
)

/** Commitment devices: a weekly metric threshold plus visible stakes. */
export const commitments = table(
  'commitments',
  {
  id: integer('id').primaryKey({ autoIncrement: true }),
  /**
   * Whose commitment this is (#7839). Null on a row written before the column existed: nothing on
   * those rows names a person, so they are the install's own and only a caller with no workspace
   * seat edits them - the rule migration 779 gave a capture's owner.
   */
  ownerId: text('owner_id'),
  title: text('title').notNull(),
  metric: text('metric').notNull(), // reviews|focus_minutes|lessons
  threshold: integer('threshold').notNull(), // weekly target
  stakes: text('stakes'), // visible social/integrity stakes
  status: text('status').notNull().default('active'),
  startedAt: text('started_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  endsAt: text('ends_at'),
  },
  // One person's commitments, newest first (#7839).
  (t) => [index('commitments_owner_idx').on(t.ownerId)],
)

/** Daily journal entry: mood, small wins, gratitude, worry dump. */
export const journalEntries = table(
  'journal_entries',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /**
     * Whose entry this is (#7736). Null is a row written before the column existed: nothing on it says
     * who wrote it, so it is shown to nobody rather than attributed by guess. Every new row carries
     * the id `worldUserId(principal)` gives, which is `'default'` for the install owner.
     */
    userId: text('user_id'),
    date: text('date').notNull(), // YYYY-MM-DD
    mood: integer('mood'), // 1-5 emoji scale (Daylio pattern)
    smallWins: text('small_wins'),
    gratitude: text('gratitude'),
    worryDump: text('worry_dump'), // exam-expressive-writing outlet
    aiInsight: text('ai_insight'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  // One entry per person per day, and the unattributed rows keep a key of their own: a unique index
  // over a nullable column does not constrain two NULLs, so each shape needs its own partial index
  // (#7736, the same shape 780 and 782 use).
  (t) => [
    uniqueIndex('journal_date_idx')
      .on(t.date)
      .where(sql`"user_id" IS NULL`),
    uniqueIndex('journal_date_owner_uq')
      .on(t.userId, t.date)
      .where(sql`"user_id" IS NOT NULL`),
  ],
)

/** Motivational quotes (seeded or user-added) with who/when/why context. */
export const quotes = table('quotes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: text('workspace_id'),
  text: text('text').notNull(),
  author: text('author').notNull(),
  context: text('context'), // who/when/why — quotes carry history
  tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
  isUserAdded: integer('is_user_added', { mode: 'boolean' }).notNull().default(false),
  favorite: integer('favorite', { mode: 'boolean' }).notNull().default(false),
  /** BCP 47 primary language of the quote text (QTS-603). 'en' for the curated English set. */
  language: text('language').notNull().default('en'),
  /** Hidden quotes stay in the library but are skipped by the daily and random picks (QTS-603). */
  hidden: integer('hidden', { mode: 'boolean' }).notNull().default(false),
  // ==== lane B3 / spec 34 (QTS-603): keep these two columns together ====
  // A wholesale take of main's schema.ts drops this block. Re-apply it whole.
  /** Where the quote came from: a book, a talk, a person. Free text, at most 200 characters. */
  source: text('source'),
  /** How the quote is offered: the daily pick, a weekly one, or only by hand (QTS-603, migration 261). */
  rotation: text('rotation').notNull().default('daily'),
  // ==== end lane B3 / spec 34 ====
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Join table: a motivational quote pinned to a WOOP goal. */
export const goalsQuotes = table(
  'goals_quotes',
  {
    goalId: integer('goal_id').notNull(),
    quoteId: integer('quote_id').notNull(),
  },
  (t) => [uniqueIndex('goals_quotes_pair_idx').on(t.goalId, t.quoteId)],
)

/** Idea inbox: staged ideas with resurfacing cadence and decay score. */
export const ideas = table(
  'ideas',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workspaceId: text('workspace_id'),
    title: text('title').notNull(),
    content: text('content').notNull().default(''),
    stage: text('stage').$type<IdeaStage>().notNull().default('seed'),
    projectId: integer('project_id'),
    tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
    resurfaceEveryDays: integer('resurface_every_days').notNull().default(14),
    lastResurfacedAt: text('last_resurfaced_at'),
    decayScore: real('decay_score').notNull().default(1.0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('ideas_project_idx').on(t.projectId), index('ideas_stage_idx').on(t.stage)],
)

/** Directed links between ideas (related/contradicts/…, Zettelkasten). */
export const ideaLinks = table(
  'idea_links',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    fromIdeaId: integer('from_idea_id')
      .notNull()
      .references(() => ideas.id, { onDelete: 'cascade' }),
    toIdeaId: integer('to_idea_id')
      .notNull()
      .references(() => ideas.id, { onDelete: 'cascade' }),
    type: text('type').$type<IdeaLinkType>().notNull().default('related'),
    context: text('context'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('idea_links_edge_uq').on(t.fromIdeaId, t.toIdeaId, t.type),
    index('idea_links_from_idx').on(t.fromIdeaId),
    index('idea_links_to_idx').on(t.toIdeaId),
  ],
)
