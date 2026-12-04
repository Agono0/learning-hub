import type { Migration } from './runner'

/**
 * The two tables the sitting screen grew (spec 24/15 ARE-174 to ARE-181, 24/18 ARE-196 to ARE-202).
 *
 * - `exam_integrity_events` is one row per recorded integrity event: a kind, a server instant, and
 *   a leave's duration. There is no content column and the module that writes here refuses every
 *   kind the spec says is never collected, so the table cannot hold a keystroke or a screenshot even
 *   by accident. The consent row is the learner's answer to the disclosure, kept for a decline as
 *   well as for a grant.
 * - `exam_oral_answers` is one row per oral answer and its rubric mark: the transcript, a reference
 *   to the recording the device keeps (never the audio), the retention choice, and the rubric as it
 *   stood when a person marked it. The unique key on (attempt, question) is what makes a re-record
 *   replace the answer instead of adding a second one.
 *
 * Number 625: the slice plan assigned it to this slice, and both tables belong to the same sitting
 * screen, so one migration carries them rather than taking a second number nobody reserved. Additive
 * and idempotent: a database created from `schema.ts` already has both tables.
 */
export const examIntegrityEventsMigration: Migration = {
  id: 625,
  name: 'exam-integrity-events',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS exam_integrity_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        attempt_id INTEGER NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
        workspace_id TEXT NOT NULL DEFAULT 'local',
        kind TEXT NOT NULL,
        at TEXT NOT NULL,
        duration_ms INTEGER,
        granted INTEGER,
        disclosure_version TEXT
      );
    `)
    ctx.createIndex('exam_integrity_events_attempt_idx', 'exam_integrity_events', ['attempt_id'])
    ctx.createIndex('exam_integrity_events_attempt_kind_idx', 'exam_integrity_events', [
      'attempt_id',
      'kind',
    ])
    ctx.createIndex('exam_integrity_events_workspace_idx', 'exam_integrity_events', [
      'workspace_id',
    ])

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS exam_oral_answers (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        attempt_id INTEGER NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
        workspace_id TEXT NOT NULL DEFAULT 'local',
        card_id INTEGER NOT NULL,
        section_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        transcript TEXT NOT NULL DEFAULT '',
        media_ref TEXT,
        duration_ms INTEGER,
        retention TEXT NOT NULL,
        recorded_at TEXT NOT NULL,
        rubric TEXT,
        mark TEXT,
        grader_id TEXT,
        graded_at TEXT,
        comment TEXT NOT NULL DEFAULT '',
        practice INTEGER NOT NULL DEFAULT 0,
        media_deleted_at TEXT
      );
    `)
    ctx.createIndex(
      'exam_oral_answers_attempt_card_uq',
      'exam_oral_answers',
      ['attempt_id', 'card_id'],
      { unique: true },
    )
    ctx.createIndex('exam_oral_answers_workspace_idx', 'exam_oral_answers', ['workspace_id'])
  },
}
