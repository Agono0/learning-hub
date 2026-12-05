import type { Migration } from './runner'

/**
 * Question flags, disputes and their decisions (spec 24/14 ARE-166..173, 24.38 ARE-330, 24.60,
 * 24.74, 24.85).
 *
 * Three tables, because they answer three different questions and must not be folded together:
 *
 * - `exam_question_flags` is what the learner marked while sitting. A flag changes nothing: it is not
 *   a claim, it has no state, and a sitting full of flags is not a sitting under dispute.
 * - `exam_disputes` is the claim about one question, with the credit the question earned when the
 *   claim was opened. That frozen baseline is what makes a decision readable years later, after other
 *   regrades have moved the question again.
 * - `exam_dispute_decisions` is append-only. A second look (an appeal) adds a row beside the first, so
 *   "a decided dispute is never silently re-decided" is a property of the storage and not a promise.
 *
 * Number 626, assigned in the section plan; 627 is the certificates table. Additive and idempotent: a
 * database created from `schema.ts` already has all three, and an existing one gets them here.
 */
export const examDisputesMigration: Migration = {
  id: 626,
  name: 'exam-disputes',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS exam_question_flags (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        attempt_id INTEGER NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
        workspace_id TEXT NOT NULL DEFAULT 'local',
        card_id INTEGER NOT NULL,
        kind TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        created_by TEXT NOT NULL
      );
    `)
    ctx.createIndex('exam_question_flags_attempt_idx', 'exam_question_flags', ['attempt_id'])
    ctx.createIndex('exam_question_flags_workspace_idx', 'exam_question_flags', ['workspace_id'])

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS exam_disputes (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        attempt_id INTEGER NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
        workspace_id TEXT NOT NULL DEFAULT 'local',
        card_id INTEGER NOT NULL,
        stable_id TEXT,
        state TEXT NOT NULL DEFAULT 'open',
        reason TEXT NOT NULL DEFAULT '',
        evidence TEXT NOT NULL DEFAULT '[]',
        credit_before REAL NOT NULL DEFAULT 0,
        opened_by TEXT NOT NULL,
        opened_at TEXT NOT NULL,
        appeal_of INTEGER,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `)
    ctx.createIndex('exam_disputes_attempt_idx', 'exam_disputes', ['attempt_id'])
    ctx.createIndex('exam_disputes_workspace_state_idx', 'exam_disputes', ['workspace_id', 'state'])

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS exam_dispute_decisions (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        dispute_id INTEGER NOT NULL REFERENCES exam_disputes(id) ON DELETE CASCADE,
        outcome TEXT NOT NULL,
        credit REAL NOT NULL,
        credit_before REAL NOT NULL,
        reason TEXT NOT NULL,
        decided_by TEXT NOT NULL,
        role TEXT NOT NULL,
        decided_at TEXT NOT NULL,
        result_version_before INTEGER,
        result_version_after INTEGER
      );
    `)
    ctx.createIndex('exam_dispute_decisions_dispute_idx', 'exam_dispute_decisions', ['dispute_id'])
  },
}
