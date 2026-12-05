import type { Migration } from './runner'

/**
 * 367, authored exam corpus (spec 24/09 ARE-128, 24/20 ARE-211). Two tables:
 * `exam_questions` holds one row per authored question with a stable id and its
 * newest revision, and `exam_question_revisions` keeps every revision
 * append-only so a past attempt can read the wording and the key it was sat
 * under. Idempotent: both statements check for the table first, so a database
 * created from schema.ts by drizzle push is left alone.
 */
export const examCorpusMigration: Migration = {
  id: 367,
  name: 'exam-corpus',
  up(ctx) {
    const tables = new Set(
      (
        ctx.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as {
          name: string
        }[]
      ).map((t) => t.name),
    )
    if (!tables.has('exam_questions')) {
      ctx.raw.exec(`
        CREATE TABLE exam_questions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          profile_id INTEGER NOT NULL REFERENCES exam_profiles(id) ON DELETE CASCADE,
          stable_id TEXT NOT NULL,
          type TEXT NOT NULL,
          level TEXT NOT NULL,
          prompt TEXT NOT NULL,
          prompt_direction TEXT NOT NULL DEFAULT 'auto',
          payload TEXT NOT NULL,
          explanation TEXT NOT NULL DEFAULT '',
          revision INTEGER NOT NULL DEFAULT 1,
          retired_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE UNIQUE INDEX exam_questions_profile_stable_uq ON exam_questions (profile_id, stable_id);
        CREATE INDEX exam_questions_profile_idx ON exam_questions (profile_id);
      `)
    }
    if (!tables.has('exam_question_revisions')) {
      ctx.raw.exec(`
        CREATE TABLE exam_question_revisions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          question_id INTEGER NOT NULL REFERENCES exam_questions(id) ON DELETE CASCADE,
          revision INTEGER NOT NULL,
          prompt TEXT NOT NULL,
          prompt_direction TEXT NOT NULL DEFAULT 'auto',
          payload TEXT NOT NULL,
          explanation TEXT NOT NULL DEFAULT '',
          key_hash TEXT NOT NULL,
          key_change INTEGER NOT NULL DEFAULT 0,
          changelog TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL
        );
        CREATE UNIQUE INDEX exam_question_revisions_q_rev_uq ON exam_question_revisions (question_id, revision);
      `)
    }
  },
}
