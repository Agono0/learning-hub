import type { Migration } from './runner'

/**
 * 808, the friction log and the habit ticks belong to a person (#8244). Number allocated in
 * `docs/migrations/reserved.md`.
 *
 * Two personal-activity tables had no owner column at all, so no predicate could narrow them:
 * `GET /api/friction` read the twenty most recent `friction_events` for the whole install -
 * `reflection` is free text someone typed at the moment a friction gate stopped them, about as
 * personal as this app stores - and the weekly review counted every habit tick in the install.
 *
 * **`friction_events` gets a backfill, and it is the one join that exists.** The row carries
 * `session_id`, and `focus_sessions.actor_id` says whose session that was, so a friction event whose
 * session still exists takes that actor. Rows with no session, or whose session was deleted, or whose
 * session carries no actor itself, stay NULL: there is nothing else on the row that says who wrote it,
 * and a guess here would put one person's reflection in another person's log.
 *
 * **`habit_logs` gets no backfill, because there is nothing to join.** The row is habit, date, note and
 * created time; `habits` carries no owner either. Every pre-808 row therefore stays NULL, which is
 * stated on #8244 as the deliberate part of the filing rather than a gap left open: I would rather it
 * be visible and unattributed than attributed by a guess about who ticked it.
 *
 * The column was written by asking what a row that already exists actually looks like, not what a new
 * one will: `friction_events.session_id` is nullable and points at a table whose actor is itself
 * nullable, which is why the backfill is three conditions and not one UPDATE.
 *
 * Both columns are nullable and nothing else changes shape. Idempotent by shape: each column is added
 * only while it is absent, and the backfill only touches rows whose actor is still NULL, so a second
 * run rewrites nothing.
 */
const MIGRATION = 'personal-activity-owner'

export const personalActivityOwnerMigration: Migration = {
  id: 808,
  name: MIGRATION,
  up(ctx) {
    if (ctx.hasTable('friction_events')) {
      const columns = ctx.raw.prepare('PRAGMA table_info("friction_events")').all() as {
        name: string
      }[]
      if (!columns.some((column) => column.name === 'actor_id')) {
        ctx.raw.exec('ALTER TABLE "friction_events" ADD COLUMN "actor_id" TEXT')
      }
      // The backfill is not part of adding the column. It used to sit inside that `if`, so a table
      // that already had `actor_id` never got its rows attributed, and the rows written between the
      // ALTER and the next run stayed unattributed for good.
      //
      // The one attribution this table can support: the session the gate fired inside.
      if (ctx.hasTable('focus_sessions')) {
        ctx.raw.exec(`UPDATE "friction_events" SET "actor_id" = (
          SELECT f."actor_id" FROM "focus_sessions" f WHERE f."id" = "friction_events"."session_id"
        ) WHERE "actor_id" IS NULL AND "session_id" IS NOT NULL AND EXISTS (
          SELECT 1 FROM "focus_sessions" f
          WHERE f."id" = "friction_events"."session_id" AND f."actor_id" IS NOT NULL
        )`)
      }
    }
    if (ctx.hasTable('habit_logs')) {
      const columns = ctx.raw.prepare('PRAGMA table_info("habit_logs")').all() as {
        name: string
      }[]
      // No backfill: `habit_logs` and `habits` carry nothing that names a person.
      if (!columns.some((column) => column.name === 'actor_id')) {
        ctx.raw.exec('ALTER TABLE "habit_logs" ADD COLUMN "actor_id" TEXT')
      }
    }
  },
}
