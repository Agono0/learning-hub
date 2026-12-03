/**
 * Session notes and follow-up proposals (spec SOC-404).
 *
 * Two new tables. `session_notes` holds a note one side left after a session, readable by the two
 * sides only. `session_followups` holds a proposal with its own state, so `declined` stays visible
 * and a task id exists only after the learner accepted.
 *
 * Number assigned at merge as main max+1; file name, object id and array position set then.
 */
import type { Migration } from './runner'

export const sessionNotesFollowupsMigration: Migration = {
  id: 543,
  name: 'session-notes-followups',
  up(ctx) {
    ctx.raw.exec(
      `CREATE TABLE IF NOT EXISTS "session_notes" (
        "id" text PRIMARY KEY NOT NULL,
        "session_id" text NOT NULL,
        "author" text NOT NULL,
        "body" text NOT NULL,
        "created_at" integer NOT NULL
      )`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "session_notes_session_idx" ON "session_notes" ("session_id", "created_at")`,
    )
    ctx.raw.exec(
      `CREATE TABLE IF NOT EXISTS "session_followups" (
        "id" text PRIMARY KEY NOT NULL,
        "session_id" text NOT NULL,
        "tutor" text NOT NULL,
        "learner" text NOT NULL,
        "title" text NOT NULL,
        "due_at" integer,
        "link" text,
        "state" text NOT NULL DEFAULT 'proposed',
        "task_id" integer,
        "created_at" integer NOT NULL,
        "decided_at" integer
      )`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "session_followups_session_idx" ON "session_followups" ("session_id", "created_at")`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "session_followups_learner_idx" ON "session_followups" ("learner", "state")`,
    )
  },
}
