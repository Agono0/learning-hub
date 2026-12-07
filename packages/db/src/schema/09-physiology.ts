/** Split from schema.ts — // ─── Physiology ───────────────────────────────────────────────────────────── */

import {
  sqliteTable as table,
  index,
  integer,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { notes } from './01-content'

// ─── Physiology ─────────────────────────────────────────────────────────────

export const physioLog = table(
  'physio_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    date: text('date').notNull(), // YYYY-MM-DD
    sleepHours: real('sleep_hours'),
    sleepQuality: integer('sleep_quality'), // 1-5
    exerciseMinutes: integer('exercise_minutes'),
    exerciseHoursAfterLearning: real('exercise_hours_after_learning'),
    caffeineCutoffHour: integer('caffeine_cutoff_hour'), // hour of day (0-23)
    arousal: integer('arousal'), // 1-10 self-rating (Yerkes-Dodson context)
    notes: text('notes'),
  },
  (t) => [uniqueIndex('physio_date_idx').on(t.date)],
)

/**
 * One finished paced-breathing session (migration 754).
 *
 * The Coherence studio used to run its pacer and store nothing, so a person who primed before study
 * left no trace and the feature could not be said to work. These columns are what the pacer itself
 * can vouch for: the protocol it ran, the plan it was set to, the time it actually ran, the breath
 * cycles it completed at that protocol's cadence and the taps the person entered. There is no
 * heart-rate, HRV, coherence or readiness column, and none may be derived from these: the studio
 * reads no pulse signal, so a row that carried such a figure would be inventing a measurement.
 *
 * A row means the session reached its planned end; an abandoned session writes nothing.
 * `localDate` freezes the reader's own calendar day at record time, so "today" in the history is
 * their day and not UTC's. Synced between devices, so it is not in `sync.ts` SKIP_TABLES, and its
 * natural key is the start instant plus the protocol (`computeRecordNaturalKey`).
 */
export const primingSessions = table(
  'priming_sessions',
  {
    id: text('id').primaryKey(),
    /** One of `BREATHING_PROTOCOLS` (packages/core/src/coherence/coherence.schema.ts). */
    protocol: text('protocol').notNull(),
    startedAt: text('started_at').notNull(),
    endedAt: text('ended_at').notNull(),
    localDate: text('local_date').notNull(),
    plannedSeconds: integer('planned_seconds').notNull(),
    practicedSeconds: integer('practiced_seconds').notNull(),
    completedCycles: integer('completed_cycles').notNull(),
    taps: integer('taps').notNull().default(0),
    /** 'physiology' | 'review' | 'focus' — the surface the session was started from. */
    source: text('source').notNull().default('physiology'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('priming_sessions_local_date_idx').on(t.localDate)],
)

export type PrimingSessionRow = typeof primingSessions.$inferSelect
