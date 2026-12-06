import type { Migration } from './runner'

/**
 * 730, the snapshot a plan share was published with.
 *
 * One nullable text column on `plan_shares`, holding the JSON of the `PlanSnapshot` the share was
 * created from (PLN-230 rule 4: a viewer sees the plan as of the last publish, not live edits).
 * Nullable because a share created before this migration has no snapshot to backfill: it is frozen
 * on its first read instead, and never changes after that. A fresh database gets the column from
 * `schema.ts`; a database without the table is left alone.
 */
export const planShareSnapshotMigration: Migration = {
  id: 730,
  name: 'plan-share-snapshot',
  up(ctx) {
    ctx.addColumn('plan_shares', 'snapshot', 'TEXT')
  },
}
