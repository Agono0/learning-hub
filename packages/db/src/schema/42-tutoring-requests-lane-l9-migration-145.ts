/** Split from schema.ts — // ─── Tutoring requests (lane L9, migration 145) ───────────────────────────── */

import { sqliteTable as table, index, integer, text } from 'drizzle-orm/sqlite-core'

// ─── Tutoring requests (lane L9, migration 145) ─────────────────────────────

/** A learner's ask to one tutor, or open to candidates (SOC-1102). No price or rating column. */
export const tutorRequests = table(
  'tutor_requests',
  {
    id: text('id').primaryKey(),
    learner: text('learner').notNull(),
    tutor: text('tutor').notNull(),
    course: text('course').notNull(),
    topic: text('topic'),
    rangeStart: integer('range_start').notNull(),
    rangeEnd: integer('range_end').notNull(),
    mode: text('mode').$type<'single' | 'open'>().notNull(),
    state: text('state').$type<'pending' | 'accepted' | 'declined' | 'expired'>().notNull(),
    declineReason: text('decline_reason'),
    createdAt: integer('created_at').notNull(),
    answeredAt: integer('answered_at'),
  },
  (t) => [
    index('tutor_requests_tutor_idx').on(t.tutor, t.state, t.createdAt),
    index('tutor_requests_learner_idx').on(t.learner, t.createdAt),
  ],
)
export type TutorRequestRow = typeof tutorRequests.$inferSelect
