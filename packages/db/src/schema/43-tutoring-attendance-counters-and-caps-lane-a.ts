/** Split from schema.ts — // ─── Tutoring attendance, counters and caps (lane A13, migrations 343 to 345) ─── */

import { sqliteTable as table, index, integer, primaryKey, text } from 'drizzle-orm/sqlite-core'

// ─── Tutoring attendance, counters and caps (lane A13, migrations 343 to 345) ───

/** One side's recorded join of a tutoring session room (SOC-403). Attendance comes from this. */
export const tutorSessionJoins = table(
  'tutor_session_joins',
  {
    sessionId: text('session_id').notNull(),
    side: text('side').$type<'tutor' | 'learner'>().notNull(),
    joinedAt: integer('joined_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.side] })],
)

/** A cancellation before the start (SOC-408). One per session; no money, fee or refund column. */
export const tutorSessionCancellations = table('tutor_session_cancellations', {
  sessionId: text('session_id').primaryKey(),
  side: text('side').$type<'tutor' | 'learner'>().notNull(),
  kind: text('kind').$type<'on_time' | 'late'>().notNull(),
  at: integer('at').notNull(),
})

/** A counter-proposed time on a request, alternating sides (SOC-402 rule 5). */
export const tutorRequestCounters = table(
  'tutor_request_counters',
  {
    id: text('id').primaryKey(),
    requestId: text('request_id').notNull(),
    side: text('side').$type<'tutor' | 'learner'>().notNull(),
    startsAt: integer('starts_at').notNull(),
    minutes: integer('minutes').notNull(),
    state: text('state').$type<'open' | 'accepted' | 'superseded' | 'ended'>().notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('tutor_request_counters_req_idx').on(t.requestId, t.createdAt)],
)

/** A tutor's weekly cap on accepted sessions (SOC-402 rule 7). Absent row means no cap. */
export const tutorWeeklyCaps = table('tutor_weekly_caps', {
  tutor: text('tutor').primaryKey(),
  cap: integer('cap').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

/** One tutor stopping, then returning (SOC-1106). A time and a count, never content or a penalty. */
export const tutorStops = table(
  'tutor_stops',
  {
    id: text('id').primaryKey(),
    tutor: text('tutor').notNull(),
    stoppedAt: integer('stopped_at').notNull(),
    declinedCount: integer('declined_count').notNull().default(0),
    resumedAt: integer('resumed_at'),
  },
  (t) => [index('tutor_stops_tutor_idx').on(t.tutor, t.stoppedAt)],
)
export type TutorStopRow = typeof tutorStops.$inferSelect

/** One learner a tutor will not take requests from (SOC-1107 rules 5 and 6). Never shown to them. */
export const tutorBlocks = table(
  'tutor_blocks',
  {
    tutor: text('tutor').notNull(),
    learner: text('learner').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.tutor, t.learner] }),
    index('tutor_blocks_learner_idx').on(t.learner),
  ],
)
export type TutorBlockRow = typeof tutorBlocks.$inferSelect
