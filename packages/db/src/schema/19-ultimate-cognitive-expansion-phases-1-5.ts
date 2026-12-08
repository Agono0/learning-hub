/** Split from schema.ts — // ─── Ultimate Cognitive Expansion (Phases 1–5) ───────────────────────────── */

import {
  sqliteTable as table,
  index,
  integer,
  primaryKey,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { cards, decks, notes } from './01-content'
import { palaces } from './02-memory-systems'
import { courses } from './04-curriculum'
import type { SpatialLocus } from '@learning-hub/core/spatial/types'
import type { DebateTurn } from '@learning-hub/core/dialectic/index'
import type {
  BinauralMode,
  HandsFreeGradeEvent,
  TmrEarcon,
} from '@learning-hub/core/circadian/index'

// ─── Ultimate Cognitive Expansion (Phases 1–5) ─────────────────────────────

export const circadianAudioSessions = table(
  'circadian_audio_sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sessionMode: text('session_mode').notNull(), // 'commute' | 'sleep_tmr' | 'wind_down'
    deckId: integer('deck_id').references(() => decks.id, { onDelete: 'set null' }),
    cardsReviewed: integer('cards_reviewed').notNull().default(0),
    durationSeconds: integer('duration_seconds').notNull().default(0),
    binauralMode: text('binaural_mode').$type<BinauralMode>(),
    handsFreeInputs: text('hands_free_inputs', { mode: 'json' }).$type<HandsFreeGradeEvent[]>(),
    // The id the client minted for one POST. A resend of the same POST carries the same id, so the
    // unique index below refuses the second row and the route grades nothing for it. NULL for rows
    // written before this column and for a client that sends no id.
    requestId: text('request_id'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('circadian_audio_sessions_mode_idx').on(t.sessionMode),
    uniqueIndex('circadian_audio_sessions_request_uq').on(t.requestId),
    index('circadian_audio_sessions_created_idx').on(t.createdAt),
  ],
)

export const tmrCues = table(
  'tmr_cues',
  {
    cardId: integer('card_id')
      .primaryKey()
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    earconSignature: text('earcon_signature', { mode: 'json' }).$type<TmrEarcon>().notNull(),
    timesCuedAwake: integer('times_cued_awake').notNull().default(0),
    timesCuedSleep: integer('times_cued_sleep').notNull().default(0),
    lastSleepCueAt: text('last_sleep_cue_at'),
    overnightGainScore: real('overnight_gain_score'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('tmr_cues_card_idx').on(t.cardId)],
)

export const conceptDagNodes = table(
  'concept_dag_nodes',
  {
    id: text('id').primaryKey(),
    courseId: integer('course_id').references(() => courses.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description'),
    masteryProb: real('mastery_prob').notNull().default(0.1),
    slipProb: real('slip_prob').notNull().default(0.1),
    guessProb: real('guess_prob').notNull().default(0.2),
    transitProb: real('transit_prob').notNull().default(0.15),
    lastAssessedAt: text('last_assessed_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('concept_dag_nodes_course_idx').on(t.courseId)],
)

export const conceptDagEdges = table(
  'concept_dag_edges',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    prerequisiteId: text('prerequisite_id')
      .notNull()
      .references(() => conceptDagNodes.id, { onDelete: 'cascade' }),
    dependentId: text('dependent_id')
      .notNull()
      .references(() => conceptDagNodes.id, { onDelete: 'cascade' }),
    weight: real('weight').notNull().default(1.0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('concept_dag_edges_prereq_idx').on(t.prerequisiteId),
    index('concept_dag_edges_dep_idx').on(t.dependentId),
    uniqueIndex('concept_dag_edges_pair_idx').on(t.prerequisiteId, t.dependentId),
  ],
)

export const cognitiveTelemetryEvents = table(
  'cognitive_telemetry_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    cardId: integer('card_id').references(() => cards.id, { onDelete: 'cascade' }),
    responseLatencyMs: integer('response_latency_ms').notNull(),
    hesitationVariance: real('hesitation_variance'),
    editChurnCount: integer('edit_churn_count').notNull().default(0),
    estimatedCli: real('estimated_cli').notNull(),
    flowZone: text('flow_zone').notNull(), // 'underload' | 'optimal_flow' | 'overload'
    interventionApplied: text('intervention_applied'), // 'none' | 'scaffold_hint' | 'worked_example' | 'format_stepdown'
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('cognitive_telemetry_card_idx').on(t.cardId),
    index('cognitive_telemetry_created_idx').on(t.createdAt),
  ],
)

export const palace3dScenes = table(
  'palace_3d_scenes',
  {
    palaceId: integer('palace_id')
      .primaryKey()
      .notNull()
      .references(() => palaces.id, { onDelete: 'cascade' }),
    environmentArchetype: text('environment_archetype').notNull().default('roman_villa'),
    cameraStartPos: text('camera_start_pos', { mode: 'json' }).$type<{
      x: number
      y: number
      z: number
      pitch: number
      yaw: number
    }>(),
    walkPath: text('walk_path', { mode: 'json' }).$type<Array<[number, number, number]>>(),
    spatialLoci: text('spatial_loci', { mode: 'json' })
      .$type<SpatialLocus[]>()
      .notNull()
      .default([]),
    audioPanningEnabled: integer('audio_panning_enabled', { mode: 'boolean' })
      .notNull()
      .default(true),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('palace_3d_scenes_palace_idx').on(t.palaceId)],
)

export const dialecticArenaDebates = table(
  'dialectic_arena_debates',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    topic: text('topic').notNull(),
    thesisAgentRole: text('thesis_agent_role').notNull(),
    antithesisAgentRole: text('antithesis_agent_role').notNull(),
    transcript: text('transcript', { mode: 'json' }).$type<DebateTurn[]>().notNull().default([]),
    learnerVerdict: text('learner_verdict'),
    learnerScore: integer('learner_score'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('dialectic_arena_debates_created_idx').on(t.createdAt)],
)

/**
 * Ambient exposure ledger: records incidental encounters of vocabulary and technical
 * terms during reading, notes, and lessons for Krashen i+1 tracking and spaced promotion.
 * Append-only table (Rule 8).
 */
export const exposureEvents = table(
  'exposure_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    token: text('token').notNull(),
    normalized: text('normalized').notNull(),
    sourceType: text('source_type')
      .$type<'reading' | 'note' | 'lesson'>()
      .notNull()
      .default('reading'),
    sourceId: integer('source_id'),
    contextSnippet: text('context_snippet'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('exposure_events_normalized_idx').on(t.normalized),
    index('exposure_events_created_idx').on(t.createdAt),
  ],
)

/**
 * Append-only ledger of completed Prototype & Exemplar categorization
 * sessions (one row per finished evaluate round-trip). A session is a
 * COMPLETED event — there is no resume and no update path: "start new" is the
 * only forward action, so the history feed stays an honest record of what the
 * learner actually did (AGENTS.md rule 8, like `revlog`/`xp_events`).
 *
 * - `trials_json`: the raw submission (typicality ratings + classifications).
 * - `metrics_json`: the engine's evaluation telemetry (TSC/CTS/MCD/CRI, model
 *   comparison, maturity band) — re-readable without re-running the fit.
 * - `accuracy`: overall classification accuracy (0-100), hoisted as a real
 *   column so day-bucket stats need no JSON parsing.
 */
export const prototypeExemplarSessions = table(
  'prototype_exemplar_sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** Canonical category set id (e.g. 'proto-bird-typicality'). */
    setId: text('set_id').notNull(),
    /** Lifecycle phase — always 'complete' today; future phases extend, never mutate. */
    phase: text('phase').notNull().default('complete'),
    /** The submitted ratings/classifications, JSON-encoded. */
    trialsJson: text('trials_json').notNull().default('[]'),
    /** The evaluation telemetry (CategorizationEvaluation), JSON-encoded. */
    metricsJson: text('metrics_json').notNull().default('{}'),
    /** Overall classification accuracy 0-100 (denormalized from metrics). */
    accuracy: real('accuracy').notNull().default(0),
    /**
     * The seat whose session this is (#7089). Nullable for the reason 754 and 766 give: the column
     * has to exist before a writer can name a seat, and a row written before it existed carries
     * NULL, which the readers treat as the install owner's.
     */
    actorId: text('actor_id'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('prototype_exemplar_sessions_created_idx').on(t.createdAt),
    // The read this column serves: one seat's own ledger, newest first.
    index('prototype_exemplar_sessions_actor_idx').on(t.actorId, t.createdAt),
  ],
)

/** ─── SP parity: task system (S3-01 batch A; Super Productivity model) ─── */

/** SP-parity task projects (S3-05 core): backlog flag, notes, color, archive. */
export const taskProjects = table('task_projects', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  notes: text('notes'),
  backlogFlag: integer('backlog_flag', { mode: 'boolean' }).notNull().default(false),
  color: text('color'),
  archivedAt: text('archived_at'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** SP-parity tags (S3-06): unique name + color; items link via task_item_tags. */
export const taskTags = table('task_tags', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  color: text('color'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** SP repeat config (S3-07): cycle d|w|m|y, interval, start/end, skip dates, re-anchor. */
export const taskRepeatCfgs = table('task_repeat_cfgs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  cycle: text('cycle').notNull(), // 'd' | 'w' | 'm' | 'y'
  interval: integer('interval').notNull().default(1),
  startDate: text('start_date'),
  endDate: text('end_date'),
  skipDates: text('skip_dates', { mode: 'json' }).$type<string[]>().notNull().default([]),
  reAnchor: text('re_anchor').notNull().default('completion'), // 'completion' | 'scheduled' | 'postponed'
  /** Optional UI title for the rule (SP generates these; user may rename). */
  title: text('title'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/**
 * SP-parity task item (S3-03): one nesting level via parent_id; per-day time
 * map; won't-do state; order = list ordinal (habits.'order' house style).
 */
export const taskItems = table(
  'task_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    parentId: integer('parent_id'), // one nesting level (SP subtasks)
    projectId: integer('project_id'),
    title: text('title').notNull(),
    notes: text('notes'),
    priority: text('priority').notNull().default('none'), // 'none' | 'low' | 'medium' | 'high'
    estimateMs: integer('estimate_ms'),
    /**
     * The workspace that owns this task (#7805). **Null on every row, and nothing reads it.** The only
     * writer of `task_items` is `repos/tasks.ts` and it does not set this column, so there is nothing
     * here to filter on yet: a read that filters on it returns no tasks at all (#8330).
     *
     * The order is the one #8327 spells out - writer, then backfill, then filter - and a filter added
     * before the first two is how a person's own tasks disappear. When a writer lands, null keeps
     * meaning the install's own row, and the read half of the scope is `inReadScope`
     * (`repos/content-scope.ts`), which admits null alongside the caller's workspace.
     */
    workspaceId: text('workspace_id'),
    /** The import batch that made this task (19.8); null on every task not made by an import. */
    importBatchId: text('import_batch_id'),
    timeSpentOnDay: text('time_spent_on_day', { mode: 'json' })
      .$type<Record<string, number>>()
      .notNull()
      .default({}), // date (YYYY-MM-DD) → ms tracked that day
    due: text('due'), // YYYY-MM-DD, or full ISO when dueWithTime
    dueWithTime: integer('due_with_time', { mode: 'boolean' }).notNull().default(false),
    deadline: text('deadline'),
    isDone: integer('is_done', { mode: 'boolean' }).notNull().default(false),
    doneAt: text('done_at'),
    wontDo: integer('wont_do', { mode: 'boolean' }).notNull().default(false), // SP "won't do"
    repeatCfgId: integer('repeat_cfg_id'),
    /** S3-20: owning section header row within the list (null = unsectioned). */
    sectionId: integer('section_id'),
    order: integer('order').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('task_items_done_idx').on(t.isDone),
    index('task_items_due_idx').on(t.due),
    index('task_items_import_batch_idx').on(t.importBatchId),
    index('task_items_parent_idx').on(t.parentId),
    index('task_items_project_idx').on(t.projectId),
    index('task_items_workspace_idx').on(t.workspaceId),
    index('task_items_repeat_idx').on(t.repeatCfgId),
  ],
)

/** task_items ↔ task_tags many-to-many (composite PK covers item→tags). */
export const taskItemTags = table(
  'task_item_tags',
  {
    itemId: integer('item_id').notNull(),
    tagId: integer('tag_id').notNull(),
  },
  (t) => [
    index('task_item_tags_tag_idx').on(t.tagId),
    primaryKey({ columns: [t.itemId, t.tagId] }),
  ],
)

/** SP per-task reminders (S3-08); exact_alarm flags the Android exact-alarm path. */
export const taskReminders = table(
  'task_reminders',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    taskId: integer('task_id').notNull(),
    remindAt: text('remind_at').notNull(),
    /** S3-08: relative-reminder offset from the due moment, in ms (at_time: null). */
    offsetMs: integer('offset_ms'),
    type: text('type').notNull().default('at_time'), // 'at_time' | 'relative'
    exactAlarm: integer('exact_alarm', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('task_reminders_at_idx').on(t.remindAt),
    index('task_reminders_task_idx').on(t.taskId),
  ],
)

/** ─── SP parity: task system batch B (S3-02; time logs, sections, views) ── */

/** SP time logs (S3-10): one row per tracked session per task per day. */
export const taskTimeLogs = table(
  'task_time_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /**
     * Whose tracked time this is (#7771). Null on a row written before the column existed, and on a
     * single-device install that holds no workspace row: the task family carries no workspace of its
     * own, so nothing on those rows says whose they are. The readers include NULL rows when the
     * install holds one workspace and exclude them when it holds several.
     */
    workspaceId: text('workspace_id'),
    taskId: integer('task_id').notNull(),
    day: text('day').notNull(), // YYYY-MM-DD
    sessionMs: integer('session_ms').notNull(),
    startedAt: text('started_at'),
    source: text('source').notNull().default('manual'), // 'manual' | 'focus' | 'idle'
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('task_time_logs_task_day_idx').on(t.taskId, t.day),
    // A workspace's own tracked time, newest day first (#7771).
    index('task_time_logs_workspace_day_idx').on(t.workspaceId, t.day),
  ],
)

/** SP task list sections (S3-02): ordered groupings inside a task list. */
export const taskSections = table('task_sections', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** SP task attachments (S3-37): files, URLs and shell commands. */
export const taskAttachments = table(
  'task_attachments',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    taskId: integer('task_id').notNull(),
    type: text('type').notNull(), // 'file' | 'url' | 'command'
    value: text('value').notNull(),
    title: text('title'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('task_attachments_task_idx').on(t.taskId)],
)

/** SP archive tiers (S3-11): young → old auto-archive state per archived task. */
export const taskArchiveTiers = table(
  'task_archive_tiers',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    taskId: integer('task_id').notNull().unique(),
    tier: text('tier').notNull().default('young'), // 'young' | 'old'
    archivedAt: text('archived_at').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('task_archive_tiers_tier_idx').on(t.tier)],
)

/** SP simple counters (S3-31): free-floating habit counters (habits kept). */
export const simpleCounters = table('simple_counters', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  label: text('label').notNull(),
  color: text('color'),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Daily counter taps (S3-90 streaks read these; unique per counter+day). */
export const simpleCounterLogs = table(
  'simple_counter_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    counterId: integer('counter_id').notNull(),
    day: text('day').notNull(), // YYYY-MM-DD
    count: integer('count').notNull().default(1),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('simple_counter_logs_day_uniq').on(t.counterId, t.day)],
)

/** SP metric days (S3-30/S3-50): one row per day — metrics map + evaluation sheet. */
export const metricDays = table('metric_days', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  day: text('day').notNull().unique(), // YYYY-MM-DD
  metrics: text('metrics', { mode: 'json' }).$type<Record<string, number>>().notNull().default({}), // metric key → ms/count that day
  impact: integer('impact'), // 1–4 (evaluation sheet, S3-50)
  energy: integer('energy'), // 1–3 (evaluation sheet, S3-50)
  reflection: text('reflection'),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** SP saved views / boards (S3-24/S3-44): built-ins are seeded, these are user views. */
export const taskViews = table(
  'task_views',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    kind: text('kind').notNull().default('custom'), // 'kanban' | 'eisenhower' | 'custom'
    filter: text('filter', { mode: 'json' }).$type<Record<string, unknown>>().notNull().default({}), // rule chips
    sortBy: text('sort_by'),
    groupBy: text('group_by'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('task_views_kind_idx').on(t.kind)],
)
