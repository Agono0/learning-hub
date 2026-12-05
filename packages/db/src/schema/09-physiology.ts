/** Split from schema.ts — // ─── Physiology ───────────────────────────────────────────────────────────── */

import { sqliteTable as table, integer, real, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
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
