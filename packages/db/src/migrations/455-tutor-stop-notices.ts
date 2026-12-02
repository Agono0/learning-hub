/**
 * A tutor stopping: the session cancellation mark and the notice record (spec SOC-1106 rule 2).
 *
 * Two additive changes. `tutor_sessions` gains who cancelled a session and when, so a learner's
 * session card can say the tutor stopped. `tutor_stop_notices` records that a learner was told once
 * per cancelled session: the stop, the learner, the session and the time it was sent. Nothing about
 * delivery state is stored, and the notice is written in the same call that sets the mark.
 *
 * Number assigned at merge as main max+1; file name, object id and array position set then.
 */
import type { Migration } from './runner'

export const tutorStopNoticesMigration: Migration = {
  id: 455,
  name: 'tutor-stop-notices',
  up(ctx) {
    const sessions = ctx.raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'tutor_sessions'`)
      .get() as { name?: string } | undefined
    if (sessions) {
      const cols = ctx.raw.prepare(`PRAGMA table_info("tutor_sessions")`).all() as Array<{
        name: string
      }>
      if (!cols.some((column) => column.name === 'cancelled_by')) {
        ctx.raw.exec(`ALTER TABLE "tutor_sessions" ADD COLUMN "cancelled_by" text`)
      }
      if (!cols.some((column) => column.name === 'cancelled_at')) {
        ctx.raw.exec(`ALTER TABLE "tutor_sessions" ADD COLUMN "cancelled_at" integer`)
      }
    }
    ctx.raw.exec(
      `CREATE TABLE IF NOT EXISTS "tutor_stop_notices" (
        "id" text PRIMARY KEY NOT NULL,
        "stop_id" text NOT NULL,
        "learner" text NOT NULL,
        "session_id" text NOT NULL,
        "sent_at" integer NOT NULL
      )`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "tutor_stop_notices_learner_idx" ON "tutor_stop_notices" ("learner", "sent_at")`,
    )
  },
}
