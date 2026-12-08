import type { Migration } from './runner'

/**
 * The mastery row gains a learner, and its keys grow to name one (#7072).
 *
 * Until now the row was one per skill per workspace, holding a single blended value: `pKnown`,
 * `attempts`, `correct` and `elo` that belong to everyone in the workspace and therefore to nobody.
 * No query could filter it to a person because there was nothing to filter on, so per-learner mastery
 * was not expressible rather than merely unshown.
 *
 * This is the expand step and only the expand step. `learner_id` is nullable, the rows that exist now
 * keep a NULL learner and keep exactly the meaning they have today, and nothing is copied onto a
 * learner or discarded. Each of those rows is one blended value with no record of how many people
 * contributed to it or in what proportion, so attributing it to one learner would invent data and
 * dropping it would discard real history; the choice belongs to whoever owns the data. The contract
 * step - make the column required, decide the blended rows - follows once that choice is made.
 *
 * The keys have to change with the column. 774's two indexes name the workspace and the skill, and a
 * row that names a learner would collide with the workspace's blended row under them, so both are
 * narrowed to the rows that still have no learner and two more are added for the rows that have one.
 * Four partial indexes rather than one composite key, for the reason 774 gives: SQLite treats every
 * NULL as distinct, so each shape that may hold a NULL needs a key of its own.
 *
 * Number 780: 774 is the mastery key's, landed; 775 the promoted-project backfill (#7636), 776 the
 * billing quotes table (#7626), 777 the course staff grants table (#7580), 778 the revlog actor
 * attribution (#6794) and 779 the capture owner columns (#2827), all landed or reserved. This
 * branch held 777 and then 779 before those were reserved and allocated; the row in
 * docs/migrations/reserved.md says so. Recorded there.
 *
 * Safe on existing data by construction: every existing row has a NULL learner, so it satisfies
 * exactly one of the two narrowed indexes and none of the two new ones, and the narrowed indexes
 * constrain a subset of the rows the old ones already constrained.
 */
const MIGRATION = 'mastery-learner-expand'

export const masteryLearnerExpandMigration: Migration = {
  id: 780,
  name: MIGRATION,
  up(ctx) {
    // Guarded, because a fresh database is created from `schema.ts` and already has this column:
    // an unguarded `ALTER TABLE … ADD COLUMN` throws `duplicate column name: learner_id` there and
    // the whole build stops at this migration (#8304). `addColumn` is the runner's idempotent form -
    // it skips when the column or the table is missing - so an existing install gains the column and
    // a fresh one carries on to the indexes below, which are `IF NOT EXISTS` and `IF EXISTS` already.
    ctx.addColumn('mastery', 'learner_id', 'TEXT')
    ctx.raw.exec(`DROP INDEX IF EXISTS "mastery_skill_install_uq";`)
    ctx.raw.exec(`DROP INDEX IF EXISTS "mastery_skill_scope_uq";`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "mastery_skill_install_uq" ON "mastery" ("skill_id") WHERE "workspace_id" IS NULL AND "learner_id" IS NULL;`,
    )
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "mastery_skill_scope_uq" ON "mastery" ("workspace_id", "skill_id") WHERE "workspace_id" IS NOT NULL AND "learner_id" IS NULL;`,
    )
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "mastery_learner_install_uq" ON "mastery" ("learner_id", "skill_id") WHERE "workspace_id" IS NULL AND "learner_id" IS NOT NULL;`,
    )
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "mastery_learner_scope_uq" ON "mastery" ("workspace_id", "learner_id", "skill_id") WHERE "workspace_id" IS NOT NULL AND "learner_id" IS NOT NULL;`,
    )
  },
}
