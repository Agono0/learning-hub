import type { Migration } from './runner'

/**
 * 807, a planned block belongs to a seat (#8209). Number allocated in `docs/migrations/reserved.md`.
 *
 * `planned_blocks` carried `workspace_id` and no learner column, and both of its unique indexes were
 * global: `planned_blocks_date_start_idx` on `(date, start_minute)` and `planned_blocks_source_uid_idx`
 * on `(source_uid)`. So a second seat's 09:00 block was **refused at the index** rather than merely
 * invisible, and an imported calendar file's UID collided across seats, which made the second seat's
 * import find the first seat's row (`listPlanImportExisting`/`applyPlanImport` exist for exactly that
 * "find the block I made last time" purpose). A learner column alone would fix neither: both indexes
 * have to be split per seat.
 *
 * The rows are one person's focus time - `planning_zone` is the zone that produced the day in the
 * learner's own calendar zone, `status` is how the block went, `actual_seconds` and
 * `partial_seconds` are seconds that person focused - so the row takes the seat and the indexes split
 * the way 780, 782, 783, 787, 804, 805 and 806 split theirs:
 *
 *   - `(date, start_minute)` over the rows with no learner and no workspace (the install's own),
 *   - `(workspace_id, learner_id, date, start_minute)` over the rows with a learner,
 *   - `(source_uid)` over the install's own rows,
 *   - `(workspace_id, learner_id, source_uid)` over the rows with a learner.
 *
 * Two indexes per rule and not one over all three columns, because SQLite treats every NULL as
 * distinct: an index over the pair would not constrain two rows whose learner is NULL, so the
 * install's own week would silently lose "one block per slot".
 *
 * **What this does to the rows already there: nothing.** Every existing row predates the column. It was
 * written by whoever could reach the route - on a one-seat install the owner, and on a multi-seat
 * install a member could already write blocks, since the accept and planner routes are open to
 * members - and nothing on the row says which. So it stays the install's own, which is the shape the
 * old global indexes constrained, and no UPDATE is issued: a backfill could only invent an owner, and
 * a wrong owner here hands one person's focus time to another.
 *
 * One more thing about those rows, because it decides how the seat is matched: 769's backfill stamped
 * every row of a one-workspace install with that workspace's id, so a pre-807 row is usually
 * `workspace_id` set and `learner_id` NULL, not NULL in both. The seat is therefore matched on
 * `learner_id` alone - a predicate that also required a NULL workspace would hide the owner's whole
 * history the moment it ran - and the install-shape indexes below constrain the rows this tree writes
 * from now on. A legacy row sits outside both partial indexes until the next rebuild replaces it,
 * which is the cost of not rewriting rows on the strength of a guess.
 *
 * **There is no read fallback from a member to the install's rows**, unlike the planner day documents
 * of 804. A day document is a setting; these rows are somebody's plan. A member who has never planned
 * anything reads an empty week and the action that plans one, which is the same answer `/planner` was
 * given today in #8106 - the empty state with the call to action, not another person's frame.
 *
 * Idempotent by shape: the column is added only while it is absent, the two old indexes are dropped by
 * name, and all four replacements are `IF NOT EXISTS`.
 */
const MIGRATION = 'planned-block-learner'

export const plannedBlockLearnerMigration: Migration = {
  id: 807,
  name: MIGRATION,
  up(ctx) {
    if (!ctx.hasTable('planned_blocks')) return
    const columns = ctx.raw.prepare('PRAGMA table_info("planned_blocks")').all() as {
      name: string
    }[]
    // Only the ALTER is conditional; the index work below runs either way, since a table that
    // already had the column would otherwise keep the install-wide indexes this migration replaces.
    if (!columns.some((column) => column.name === 'learner_id')) {
      ctx.raw.exec('ALTER TABLE "planned_blocks" ADD COLUMN "learner_id" TEXT')
    }
    // The two global indexes this replaces: unique across the whole install, which is what refused a
    // second seat's 09:00 and collided two seats' imported UIDs. Dropped before their replacements.
    ctx.raw.exec('DROP INDEX IF EXISTS "planned_blocks_date_start_idx"')
    ctx.raw.exec('DROP INDEX IF EXISTS "planned_blocks_source_uid_idx"')
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS planned_blocks_date_start_idx ON "planned_blocks" ("date", "start_minute") WHERE "learner_id" IS NULL AND "workspace_id" IS NULL',
    )
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS planned_blocks_learner_date_start_uq ON "planned_blocks" ("workspace_id", "learner_id", "date", "start_minute") WHERE "learner_id" IS NOT NULL',
    )
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS planned_blocks_source_uid_idx ON "planned_blocks" ("source_uid") WHERE "learner_id" IS NULL AND "workspace_id" IS NULL',
    )
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS planned_blocks_learner_source_uid_uq ON "planned_blocks" ("workspace_id", "learner_id", "source_uid") WHERE "learner_id" IS NOT NULL',
    )
  },
}
