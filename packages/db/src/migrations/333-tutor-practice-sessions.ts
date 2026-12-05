import type { Migration } from './runner'

/**
 * 333, voice tutor practice session records (spec 46.05 MTC-504).
 *
 * One row per voice tutor session. A session is practice, never a review: this table exists so the next
 * review can see that a card was walked to the answer in tutoring, and it deliberately carries no grade, no
 * revlog reference and no FSRS state. `card_id` has no foreign key on purpose: deleting a card must not
 * delete the learner's record of having practised it.
 *
 * `card_id` is nullable and `topic_key` is not, because the tutor can run on a typed topic with no card at
 * all (MTC-502 grounding order). `topic_key` is the normalized topic from `tutorTopicKey`, so the same topic
 * typed twice is one thread; `topic` keeps the learner's own words.
 *
 * `owner_id` is the principal's actor id from the verified session, never a client field.
 *
 * Not `tutor_sessions`: that table is lane L9's human tutoring bookings (migration 143, SOC-1104). Additive
 * and idempotent.
 */
export const tutorPracticeSessionsMigration: Migration = {
  id: 333,
  name: 'tutor-practice-sessions',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "tutor_practice_sessions" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "owner_id" TEXT NOT NULL,
      "card_id" INTEGER,
      "topic_key" TEXT NOT NULL,
      "topic" TEXT NOT NULL,
      "final_rung" INTEGER NOT NULL,
      "revealed_answer" INTEGER NOT NULL,
      "attempt_count" INTEGER NOT NULL,
      "turn_count" INTEGER NOT NULL,
      "started_at" TEXT NOT NULL,
      "last_turn_at" TEXT NOT NULL,
      "completed_at" TEXT
    );`)
    ctx.createIndex('tutor_practice_sessions_owner_card_idx', 'tutor_practice_sessions', [
      'owner_id',
      'card_id',
      'last_turn_at',
    ])
    ctx.createIndex('tutor_practice_sessions_owner_topic_idx', 'tutor_practice_sessions', [
      'owner_id',
      'topic_key',
      'last_turn_at',
    ])
  },
}
