import type { Migration } from './runner'

/**
 * 710, the tables a course discussion needs, and the index that makes an old answer findable
 * (spec 20.9, LMS-100 to LMS-103).
 *
 * The rules already existed and had nowhere to live: `packages/core/src/discussion/` decides who may
 * ask, who may answer, what a removal leaves behind and how a search result is shaped, and nothing
 * stored the rows those rules read (docs/wiring-backlog.md). This migration is the storage they
 * name, in their own vocabulary:
 *
 *   course_questions      id, course_id, lesson_id, block_id, author_id, body, anonymous,
 *                         created_at, edited_at, removed_at (LMS-100).
 *   course_answers        id, question_id, author_id, body, teacher_answer, accepted, created_at,
 *                         edited_at, removed_at (LMS-101). `teacher_answer` is written from the
 *                         server's role, never from a request.
 *   discussion_removals   the actor, the item, the reason and the time, and no content (LMS-103
 *                         rule 6): a record that kept the body would leak what it put away.
 *   discussion_appeals    one appeal against one removal, inside fourteen days (LMS-103 rule 4).
 *   discussion_reports    a learner's report, routed to the course's teachers (LMS-103 rule 8).
 *
 * Two invariants are constraints rather than conventions, because the code is not the only writer a
 * database will ever see: `course_answers_one_accepted_uq` is a partial unique index on
 * `question_id WHERE accepted = 1`, so a question cannot hold two accepted answers even after a
 * crash mid-accept; `discussion_removals_item_uq` and `discussion_appeals_removal_uq` hold "one
 * removal per item" and "one appeal per removal".
 *
 * `fts_course_discussion` is the search index (LMS-102). One row per live question: `ref` is the
 * question id, `course` the course, `text` the question body followed by the bodies of its live
 * answers, so a question is found by words in an answer it received. Triggers keep it current on
 * every write, so a new answer is searchable at once rather than after a sweep, and a removed
 * question leaves the index in the same statement that removed it. Like 003 and 018 this bails out
 * when a build has no FTS5: the tables still land, and search falls back to a scan.
 *
 * Additive: five new tables, no existing row rewritten, no backfill beyond the index of an empty
 * table.
 */
export const courseDiscussionMigration: Migration = {
  id: 710,
  name: 'course-discussion',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_questions (
        id TEXT PRIMARY KEY,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
        block_id TEXT,
        author_id TEXT NOT NULL,
        body TEXT NOT NULL,
        anonymous INTEGER NOT NULL DEFAULT false,
        created_at INTEGER NOT NULL,
        edited_at INTEGER,
        removed_at INTEGER
      );
      CREATE INDEX IF NOT EXISTS course_questions_lesson_idx ON course_questions (lesson_id, created_at);
      CREATE INDEX IF NOT EXISTS course_questions_course_idx ON course_questions (course_id, created_at);
      CREATE INDEX IF NOT EXISTS course_questions_author_idx ON course_questions (author_id);

      CREATE TABLE IF NOT EXISTS course_answers (
        id TEXT PRIMARY KEY,
        question_id TEXT NOT NULL REFERENCES course_questions(id) ON DELETE CASCADE,
        author_id TEXT NOT NULL,
        body TEXT NOT NULL,
        teacher_answer INTEGER NOT NULL DEFAULT false,
        accepted INTEGER NOT NULL DEFAULT false,
        created_at INTEGER NOT NULL,
        edited_at INTEGER,
        removed_at INTEGER
      );
      CREATE INDEX IF NOT EXISTS course_answers_question_idx ON course_answers (question_id, created_at);
      CREATE UNIQUE INDEX IF NOT EXISTS course_answers_one_accepted_uq
        ON course_answers (question_id) WHERE "accepted" = 1;

      CREATE TABLE IF NOT EXISTS discussion_removals (
        id TEXT PRIMARY KEY,
        item_id TEXT NOT NULL,
        item_kind TEXT NOT NULL,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        reason TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS discussion_removals_item_uq
        ON discussion_removals (item_id, item_kind);
      CREATE INDEX IF NOT EXISTS discussion_removals_course_idx
        ON discussion_removals (course_id, created_at);

      CREATE TABLE IF NOT EXISTS discussion_appeals (
        id TEXT PRIMARY KEY,
        removal_id TEXT NOT NULL REFERENCES discussion_removals(id) ON DELETE CASCADE,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        appellant_id TEXT NOT NULL,
        asked_at INTEGER NOT NULL,
        state TEXT NOT NULL DEFAULT 'asked',
        decided_at INTEGER,
        decided_by TEXT
      );
      CREATE UNIQUE INDEX IF NOT EXISTS discussion_appeals_removal_uq
        ON discussion_appeals (removal_id);
      CREATE INDEX IF NOT EXISTS discussion_appeals_course_idx
        ON discussion_appeals (course_id, asked_at);

      CREATE TABLE IF NOT EXISTS discussion_reports (
        id TEXT PRIMARY KEY,
        item_id TEXT NOT NULL,
        item_kind TEXT NOT NULL,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        reporter_id TEXT NOT NULL,
        reason TEXT,
        created_at INTEGER NOT NULL,
        resolved_at INTEGER,
        resolved_by TEXT
      );
      CREATE UNIQUE INDEX IF NOT EXISTS discussion_reports_reporter_uq
        ON discussion_reports (item_id, item_kind, reporter_id);
      CREATE INDEX IF NOT EXISTS discussion_reports_course_idx
        ON discussion_reports (course_id, resolved_at);
    `)

    // feature-detect FTS5 once, the way 003 does: without it the tables above still land and
    // search falls back to a scan, so the discussion works and is only slower.
    try {
      ctx.raw.exec('CREATE VIRTUAL TABLE IF NOT EXISTS fts_fts5probe USING fts5(x)')
      ctx.raw.exec('DROP TABLE IF EXISTS fts_fts5probe')
    } catch {
      return
    }

    ctx.raw.exec(
      `CREATE VIRTUAL TABLE IF NOT EXISTS fts_course_discussion USING fts5(ref UNINDEXED, course UNINDEXED, text)`,
    )
    for (const trigger of [
      'fts_course_discussion_question_ai',
      'fts_course_discussion_question_au',
      'fts_course_discussion_question_ad',
      'fts_course_discussion_answer_ai',
      'fts_course_discussion_answer_au',
      'fts_course_discussion_answer_ad',
    ]) {
      ctx.raw.exec(`DROP TRIGGER IF EXISTS ${trigger}`)
    }

    /** One live question's row: its own words followed by the words of the answers it still has. */
    const rowFor = (questionId: string) => `
      INSERT INTO fts_course_discussion(ref, course, text)
      SELECT q.id, q.course_id,
             q.body || ' ' || coalesce((
               SELECT group_concat(a.body) FROM course_answers a
               WHERE a.question_id = q.id AND a.removed_at IS NULL
             ), '')
      FROM course_questions q
      WHERE q.id = ${questionId} AND q.removed_at IS NULL;`

    ctx.raw
      .exec(`CREATE TRIGGER fts_course_discussion_question_ai AFTER INSERT ON course_questions BEGIN
      DELETE FROM fts_course_discussion WHERE ref = new.id;
      ${rowFor('new.id')}
    END;`)

    // Any update recomputes the row, and an update that sets removed_at leaves none: the index
    // cannot hold a question a reader may not see.
    ctx.raw
      .exec(`CREATE TRIGGER fts_course_discussion_question_au AFTER UPDATE ON course_questions BEGIN
      DELETE FROM fts_course_discussion WHERE ref = old.id;
      ${rowFor('new.id')}
    END;`)

    ctx.raw
      .exec(`CREATE TRIGGER fts_course_discussion_question_ad AFTER DELETE ON course_questions BEGIN
      DELETE FROM fts_course_discussion WHERE ref = old.id;
    END;`)

    ctx.raw
      .exec(`CREATE TRIGGER fts_course_discussion_answer_ai AFTER INSERT ON course_answers BEGIN
      DELETE FROM fts_course_discussion WHERE ref = new.question_id;
      ${rowFor('new.question_id')}
    END;`)

    ctx.raw
      .exec(`CREATE TRIGGER fts_course_discussion_answer_au AFTER UPDATE ON course_answers BEGIN
      DELETE FROM fts_course_discussion WHERE ref = old.question_id;
      ${rowFor('old.question_id')}
      DELETE FROM fts_course_discussion WHERE ref = new.question_id;
      ${rowFor('new.question_id')}
    END;`)

    ctx.raw
      .exec(`CREATE TRIGGER fts_course_discussion_answer_ad AFTER DELETE ON course_answers BEGIN
      DELETE FROM fts_course_discussion WHERE ref = old.question_id;
      ${rowFor('old.question_id')}
    END;`)

    // Backfill: DELETE+INSERT like 003/018, so a re-run after a partial write is the same table.
    ctx.raw.exec(`DELETE FROM fts_course_discussion;`)
    ctx.raw.exec(`
      INSERT INTO fts_course_discussion(ref, course, text)
      SELECT q.id, q.course_id,
             q.body || ' ' || coalesce((
               SELECT group_concat(a.body) FROM course_answers a
               WHERE a.question_id = q.id AND a.removed_at IS NULL
             ), '')
      FROM course_questions q
      WHERE q.removed_at IS NULL;
    `)
  },
}
