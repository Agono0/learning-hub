/** Split from schema.ts — // ─── Elaborative Interrogation (fact bank, adaptive state, attempt log) ───── */

import {
  sqliteTable as table,
  index,
  integer,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { cards } from './01-content'
import { tags } from './54-capture-inbox-rules-l6-spec-17-25-rls-001-00'

// ─── Elaborative Interrogation (fact bank, adaptive state, attempt log) ─────

export const eiFacts = table(
  'ei_facts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    statement: text('statement').notNull(),
    keyTerms: text('key_terms', { mode: 'json' }).$type<string[]>().notNull().default([]),
    priorKnowledge: real('prior_knowledge').notNull().default(0.5),
    archivedAt: text('archived_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('ei_facts_archived_idx').on(t.archivedAt)],
)

export const eiFactStates = table('ei_fact_states', {
  factId: integer('fact_id')
    .primaryKey()
    .references(() => eiFacts.id, { onDelete: 'cascade' }),
  level: integer('level').notNull().default(1),
  attempts: integer('attempts').notNull().default(0),
  bestScore: real('best_score').notNull().default(0),
  lastScore: real('last_score').notNull().default(0),
  streak: integer('streak').notNull().default(0),
  intervalDays: real('interval_days').notNull().default(0),
  dueDay: integer('due_day').notNull().default(0),
  stylesSeen: text('styles_seen', { mode: 'json' }).$type<string[]>().notNull().default([]),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** Append-only: one row per graded explanation. Never updated. */
export const eiAttempts = table(
  'ei_attempts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    factId: integer('fact_id')
      .notNull()
      .references(() => eiFacts.id, { onDelete: 'cascade' }),
    style: text('style').notNull(),
    answer: text('answer').notNull(),
    score: real('score').notNull(),
    band: text('band').notNull(),
    predicted: real('predicted'),
    fsrsRating: integer('fsrs_rating').notNull(),
    rubric: text('rubric', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('ei_attempts_fact_idx').on(t.factId, t.createdAt),
    index('ei_attempts_created_idx').on(t.createdAt),
  ],
)

/** Append-only history of retrieval-induced-forgetting audits (one summary row per saved audit). */
export const rifAudits = table(
  'rif_audits',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** Deck the audit was limited to, or null for every deck. Not a foreign key: history outlives decks. */
    deckId: integer('deck_id'),
    windowDays: integer('window_days').notNull(),
    scanned: integer('scanned').notNull(),
    clustered: integer('clustered').notNull(),
    atRisk: integer('at_risk').notNull(),
    watch: integer('watch').notNull(),
    meanRisk: real('mean_risk').notNull(),
    /** The riskiest cards at the time: [{ cardId, risk, band }]. */
    top: text('top', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [index('rif_audits_created_idx').on(t.createdAt)],
)

/** Cards the learner excluded from the guard. One row per card; restoring clears `active` instead of deleting. */
export const rifDismissals = table(
  'rif_dismissals',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    cardId: integer('card_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    reason: text('reason'),
    /** false after a restore. The row stays so the restore wins over an older dismissal on another device (last write wins by updated_at). */
    active: integer('active', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('rif_dismissals_card_idx').on(t.cardId)],
)

/**
 * The learner's decision about a lookalike pair of cards (confirmed as a real
 * confusion, or dismissed as harmless). card_a_id is always the smaller id.
 * Mutable and synced with last write wins by updated_at. A reset sets status
 * to 'cleared' and keeps the row, so it wins over an older decision on another device.
 */
export const interferencePairs = table(
  'interference_pairs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    cardAId: integer('card_a_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    cardBId: integer('card_b_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    status: text('status').$type<'confirmed' | 'dismissed' | 'cleared'>().notNull(),
    note: text('note'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('interference_pairs_ab_idx').on(t.cardAId, t.cardBId)],
)

/**
 * Discrimination drill tallies, one row per pair per UTC day (counts are added
 * to the day's row, so growth is bounded and nothing is deleted). Mutable, synced
 * with last write wins by updated_at.
 */
export const interferenceDrills = table(
  'interference_drills',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    cardAId: integer('card_a_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    cardBId: integer('card_b_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    /** UTC day, YYYY-MM-DD. */
    day: text('day').notNull(),
    correct: integer('correct').notNull().default(0),
    total: integer('total').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('interference_drills_ab_day_idx').on(t.cardAId, t.cardBId, t.day)],
)

/** Where and when the learner studied. Mutable (ended later), synced with last write wins by updated_at. */
export const contextSessions = table(
  'context_sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    startedAt: text('started_at').notNull(),
    /** null while the session is open. */
    endedAt: text('ended_at'),
    /** Normalised place name (lower case, at most 40 chars). */
    place: text('place').notNull(),
    noise: text('noise'),
    tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('context_sessions_start_place_idx').on(t.startedAt, t.place),
    index('context_sessions_started_idx').on(t.startedAt),
  ],
)

/** Places and hours the learner must perform in (an exam hall, a work desk). Archived, never deleted, so sync stays consistent. */
export const contextGoals = table(
  'context_goals',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    label: text('label').notNull(),
    place: text('place').notNull(),
    startHour: integer('start_hour').notNull(),
    endHour: integer('end_hour').notNull(),
    noise: text('noise'),
    archivedAt: text('archived_at'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [uniqueIndex('context_goals_label_place_idx').on(t.label, t.place)],
)
