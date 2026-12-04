import type { Migration } from './runner'

/**
 * Course authoring: the changelog, the release note and the feedback inbox
 * (spec 20.22 LMS-216..220, 20.26 LMS-241..245).
 *
 * Five tables. A changelog entry is one stored change, a release note is the author's own words
 * with the texts an edit replaced kept beside them, a feedback note is a learner's note with the
 * state it moved through, a reply is the one answer an author may give to a note, and an issue is
 * the merge of several notes that closing never deletes.
 *
 * Number 667, assigned to section 6 slice I. Additive and idempotent: `schema.ts` already declares
 * every table, and this step brings an existing database up to it.
 */
export const courseAuthoringMigration: Migration = {
  id: 667,
  name: 'course-authoring',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_changelog_entries (
        id TEXT NOT NULL,
        workspace_id TEXT NOT NULL,
        course_id TEXT NOT NULL,
        edition TEXT NOT NULL,
        entity TEXT NOT NULL,
        kind TEXT NOT NULL,
        key TEXT NOT NULL,
        label TEXT NOT NULL,
        field TEXT,
        before TEXT,
        after TEXT,
        detail_from TEXT,
        detail_to TEXT,
        at TEXT NOT NULL,
        PRIMARY KEY (workspace_id, id)
      );
    `)
    ctx.createIndex('course_changelog_course_idx', 'course_changelog_entries', [
      'workspace_id',
      'course_id',
      'edition',
      'at',
    ])

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_release_notes (
        id TEXT NOT NULL,
        workspace_id TEXT NOT NULL,
        course_id TEXT NOT NULL,
        edition TEXT NOT NULL,
        body TEXT NOT NULL,
        locale TEXT NOT NULL,
        at INTEGER NOT NULL,
        history TEXT NOT NULL DEFAULT '[]',
        updated_at TEXT NOT NULL,
        PRIMARY KEY (workspace_id, id)
      );
    `)
    ctx.createIndex(
      'course_release_notes_edition_uq',
      'course_release_notes',
      ['workspace_id', 'course_id', 'edition'],
      { unique: true },
    )

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_feedback_notes (
        id TEXT NOT NULL,
        workspace_id TEXT NOT NULL,
        course_id TEXT NOT NULL,
        unit_id TEXT NOT NULL,
        edition TEXT NOT NULL,
        learner_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        body TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'pending',
        at INTEGER NOT NULL,
        share_name INTEGER NOT NULL DEFAULT 0,
        read_at INTEGER,
        PRIMARY KEY (workspace_id, id)
      );
    `)
    ctx.createIndex('course_feedback_course_idx', 'course_feedback_notes', [
      'workspace_id',
      'course_id',
      'at',
    ])
    ctx.createIndex('course_feedback_learner_idx', 'course_feedback_notes', [
      'workspace_id',
      'learner_id',
      'at',
    ])

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_feedback_replies (
        id TEXT NOT NULL,
        workspace_id TEXT NOT NULL,
        note_id TEXT NOT NULL,
        author_id TEXT NOT NULL,
        body TEXT NOT NULL,
        at INTEGER NOT NULL,
        PRIMARY KEY (workspace_id, id)
      );
    `)
    ctx.createIndex(
      'course_feedback_replies_note_uq',
      'course_feedback_replies',
      ['workspace_id', 'note_id'],
      { unique: true },
    )

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_feedback_issues (
        id TEXT NOT NULL,
        workspace_id TEXT NOT NULL,
        course_id TEXT NOT NULL,
        unit_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        edition TEXT NOT NULL,
        note_ids TEXT NOT NULL DEFAULT '[]',
        state TEXT NOT NULL DEFAULT 'open',
        reason TEXT,
        at INTEGER NOT NULL,
        PRIMARY KEY (workspace_id, id)
      );
    `)
    ctx.createIndex('course_feedback_issues_unit_idx', 'course_feedback_issues', [
      'workspace_id',
      'course_id',
      'unit_id',
    ])
  },
}
