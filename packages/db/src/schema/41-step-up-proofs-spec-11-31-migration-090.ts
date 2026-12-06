/** Split from schema.ts — // ─── Step-up proofs (spec 11.31, migration 090) ───────────────────────────── */

import { sqliteTable as table, index, integer, primaryKey, text } from 'drizzle-orm/sqlite-core'
import { courses } from './04-curriculum'
import { guilds } from './17-multiplayer-guilds-1v1-duels-seasonal-progre'

// ─── Step-up proofs (spec 11.31, migration 090) ─────────────────────────────

/**
 * One fresh proof for a sensitive action (PRM-351). A proof stands five minutes and only for the
 * action it was given for, so the row carries the action rather than a boolean on the session.
 */
export const stepUpProofs = table(
  'step_up_proofs',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    action: text('action').notNull(),
    /** 'password' | 'passkey' | 'second-factor'. */
    method: text('method').notNull(),
    at: text('at').notNull(),
  },
  (t) => [index('step_up_proofs_session_idx').on(t.sessionId, t.at)],
)
export type StepUpProofRow = typeof stepUpProofs.$inferSelect

/**
 * One failed proof attempt (PRM-351 rule 3). Three inside ten minutes lock the action for thirty
 * minutes; the session stays signed in.
 */
export const stepUpFailures = table(
  'step_up_failures',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    action: text('action').notNull(),
    at: text('at').notNull(),
  },
  (t) => [index('step_up_failures_session_idx').on(t.sessionId, t.action, t.at)],
)
export type StepUpFailureRow = typeof stepUpFailures.$inferSelect
/** Officer mutes (SOC-1803). A mute stops posting, never reading, and ends at `endsAt`. */
export const guildMutes = table(
  'guild_mutes',
  {
    id: text('id').primaryKey(),
    guildId: integer('guild_id')
      .notNull()
      .references(() => guilds.id, { onDelete: 'cascade' }),
    alias: text('alias').notNull(),
    mutedBy: text('muted_by').notNull(),
    period: text('period').$type<'1h' | '1d' | '7d'>().notNull(),
    startsAt: integer('starts_at').notNull(),
    endsAt: integer('ends_at').notNull(),
  },
  (t) => [index('guild_mutes_guild_idx').on(t.guildId, t.alias)],
)

/** Moderation log: alias, action, period and time. No message text, and never rewritten. */
export const guildModLog = table(
  'guild_mod_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    guildId: integer('guild_id')
      .notNull()
      .references(() => guilds.id, { onDelete: 'cascade' }),
    actor: text('actor').notNull(),
    action: text('action').notNull(),
    target: text('target'),
    period: text('period'),
    at: integer('at').notNull(),
  },
  (t) => [index('guild_mod_log_guild_idx').on(t.guildId, t.at)],
)

/** A deck shared to a guild (SOC-1201). The snapshot holds card text only, never notes or history. */
export const sharedDecks = table(
  'shared_decks',
  {
    id: text('id').primaryKey(),
    guildId: integer('guild_id')
      .notNull()
      .references(() => guilds.id, { onDelete: 'cascade' }),
    sourceDeckId: integer('source_deck_id'),
    ownerAlias: text('owner_alias').notNull(),
    title: text('title').notNull(),
    version: integer('version').notNull().default(1),
    snapshot: text('snapshot', { mode: 'json' })
      .$type<{ id: string; front: string; back: string }[]>()
      .notNull(),
    commentsEnabled: integer('comments_enabled', { mode: 'boolean' }).notNull().default(false),
    sharedAt: integer('shared_at').notNull(),
    removedAt: integer('removed_at'),
  },
  (t) => [index('shared_decks_guild_idx').on(t.guildId, t.removedAt)],
)

/** A member's own deck copy of a share. Their answers and schedule stay in their own deck. */
export const sharedDeckCopies = table(
  'shared_deck_copies',
  {
    shareId: text('share_id')
      .notNull()
      .references(() => sharedDecks.id, { onDelete: 'cascade' }),
    alias: text('alias').notNull(),
    copyDeckId: integer('copy_deck_id').notNull(),
    version: integer('version').notNull(),
    copiedAt: integer('copied_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.shareId, t.alias] })],
)

/** Share, update and removal log with counts only, no card text. */
export const sharedDeckLog = table(
  'shared_deck_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    shareId: text('share_id').notNull(),
    guildId: integer('guild_id').notNull(),
    actor: text('actor').notNull(),
    action: text('action').notNull(),
    added: integer('added'),
    changed: integer('changed'),
    removed: integer('removed'),
    at: integer('at').notNull(),
  },
  (t) => [index('shared_deck_log_share_idx').on(t.shareId, t.at)],
)

/** Tutor profile (SOC-1101). No price, rating or rank column exists, on purpose. */
export const tutorProfiles = table('tutor_profiles', {
  alias: text('alias').primaryKey(),
  zone: text('zone').notNull().default('UTC'),
  paused: integer('paused', { mode: 'boolean' }).notNull().default(false),
  courses: text('courses', { mode: 'json' }).$type<string[]>().notNull().default([]),
  taughtBefore: text('taught_before', { mode: 'json' }).$type<string[]>().notNull().default([]),
  updatedAt: integer('updated_at').notNull(),
})

export const tutorWindows = table(
  'tutor_windows',
  {
    id: text('id').primaryKey(),
    alias: text('alias')
      .notNull()
      .references(() => tutorProfiles.alias, { onDelete: 'cascade' }),
    weekday: integer('weekday').notNull(),
    startMin: integer('start_min').notNull(),
    endMin: integer('end_min').notNull(),
  },
  (t) => [index('tutor_windows_alias_idx').on(t.alias)],
)

export const tutorDeclines = table(
  'tutor_declines',
  {
    tutor: text('tutor').notNull(),
    learner: text('learner').notNull(),
    count: integer('count').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.tutor, t.learner] })],
)

/** Tutor safeguarding checks (SOC-1501). One row per check, with an optional expiry. */
export const tutorChecks = table(
  'tutor_checks',
  {
    alias: text('alias').notNull(),
    checkName: text('check_name').notNull(),
    completedAt: integer('completed_at').notNull(),
    expiresAt: integer('expires_at'),
  },
  (t) => [primaryKey({ columns: [t.alias, t.checkName] })],
)

/** A safeguarding report filed from a session (SOC-1505). It never names its reporter to others. */
export const safeguardingReports = table(
  'safeguarding_reports',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    reporter: text('reporter').notNull(),
    accounts: text('accounts', { mode: 'json' }).$type<string[]>().notNull().default([]),
    includeText: integer('include_text', { mode: 'boolean' }).notNull().default(false),
    filedAt: integer('filed_at').notNull(),
    reviewer: text('reviewer'),
    retentionUntil: integer('retention_until').notNull(),
    resolvedAt: integer('resolved_at'),
    resolution: text('resolution'),
  },
  (t) => [index('safeguarding_reports_open_idx').on(t.resolvedAt, t.filedAt)],
)

/** A guardian link showing dates, durations, subject and outcome only (SOC-1504). */
export const guardianLinks = table(
  'guardian_links',
  {
    id: text('id').primaryKey(),
    learner: text('learner').notNull(),
    scope: text('scope').notNull().default('dates_and_durations'),
    createdAt: integer('created_at').notNull(),
    revokedAt: integer('revoked_at'),
  },
  (t) => [index('guardian_links_learner_idx').on(t.learner)],
)

/** A tutoring session record (SOC-1104). Notes are shown to the other side only when shared. */
export const tutorSessions = table(
  'tutor_sessions',
  {
    id: text('id').primaryKey(),
    tutor: text('tutor').notNull(),
    learner: text('learner').notNull(),
    course: text('course').notNull(),
    topic: text('topic'),
    startsAt: integer('starts_at').notNull(),
    endsAt: integer('ends_at').notNull(),
    noteTutor: text('note_tutor'),
    noteLearner: text('note_learner'),
    sharedTutor: integer('shared_tutor', { mode: 'boolean' }).notNull().default(false),
    sharedLearner: integer('shared_learner', { mode: 'boolean' }).notNull().default(false),
    markedMissedBy: text('marked_missed_by'),
    confirmedBy: text('confirmed_by', { mode: 'json' }).$type<string[]>().notNull().default([]),
    endedBy: text('ended_by'),
    endedForSafeguarding: integer('ended_for_safeguarding', { mode: 'boolean' })
      .notNull()
      .default(false),
    /** A stop by the tutor marks the future session cancelled, with no penalty attached. */
    cancelledBy: text('cancelled_by'),
    cancelledAt: integer('cancelled_at'),
    /**
     * Each side rates the other 1 to 5 with an optional comment (SOC-403 rule 5). The pair of
     * columns is read only through `aggregateRating`, and only from the minimum count up; no read
     * hands out one side's score, its author or a count below that minimum.
     */
    tutorRating: integer('tutor_rating'),
    tutorRatingComment: text('tutor_rating_comment'),
    tutorRatedAt: integer('tutor_rated_at'),
    learnerRating: integer('learner_rating'),
    learnerRatingComment: text('learner_rating_comment'),
    learnerRatedAt: integer('learner_rated_at'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('tutor_sessions_tutor_idx').on(t.tutor, t.startsAt),
    index('tutor_sessions_learner_idx').on(t.learner, t.startsAt),
  ],
)

/**
 * The record that a learner was told once that a tutor stopped (spec SOC-1106 rule 2). Narrow on
 * purpose: the stop, the learner, the session and the time it was sent. Nothing about delivery
 * state, because a notice is written in the same transaction that cancels the session.
 */
export const tutorStopNotices = table(
  'tutor_stop_notices',
  {
    id: text('id').primaryKey(),
    stopId: text('stop_id').notNull(),
    learner: text('learner').notNull(),
    sessionId: text('session_id').notNull(),
    sentAt: integer('sent_at').notNull(),
  },
  (t) => [index('tutor_stop_notices_learner_idx').on(t.learner, t.sentAt)],
)

/**
 * A note a tutor leaves after a session (spec SOC-404 rule 1). Readable by the two sides of the
 * session and nobody else; it is never inserted into a shared deck or course (rule 8).
 */
export const sessionNotes = table(
  'session_notes',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    author: text('author').notNull(),
    body: text('body').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('session_notes_session_idx').on(t.sessionId, t.createdAt)],
)

/**
 * A follow-up a tutor proposes after a session (spec SOC-404). `state` is visible to both sides and
 * `declined` is a state of its own: folding it into "never proposed" would lose the record that
 * stops a tutor proposing the same follow-up again. `task_id` is set only by an acceptance, so the
 * planner holds nothing before the learner agrees (rule 3).
 */
export const sessionFollowups = table(
  'session_followups',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id').notNull(),
    tutor: text('tutor').notNull(),
    learner: text('learner').notNull(),
    title: text('title').notNull(),
    dueAt: integer('due_at'),
    link: text('link'),
    state: text('state').notNull().default('proposed'),
    taskId: integer('task_id'),
    createdAt: integer('created_at').notNull(),
    decidedAt: integer('decided_at'),
  },
  (t) => [
    index('session_followups_session_idx').on(t.sessionId, t.createdAt),
    index('session_followups_learner_idx').on(t.learner, t.state),
  ],
)

/** A report of group content (SOC-501). The snapshot is the item as it was at report time. */
export const guildReports = table(
  'guild_reports',
  {
    id: text('id').primaryKey(),
    guildId: integer('guild_id')
      .notNull()
      .references(() => guilds.id, { onDelete: 'cascade' }),
    reporter: text('reporter').notNull(),
    itemKey: text('item_key').notNull(),
    reason: text('reason').notNull(),
    snapshot: text('snapshot').notNull(),
    createdAt: integer('created_at').notNull(),
    reviewer: text('reviewer'),
    resolution: text('resolution'),
    resolutionNote: text('resolution_note'),
    decidedAt: integer('decided_at'),
  },
  (t) => [
    index('guild_reports_queue_idx').on(t.guildId, t.resolution, t.createdAt),
    index('guild_reports_reporter_idx').on(t.reporter, t.itemKey),
  ],
)
