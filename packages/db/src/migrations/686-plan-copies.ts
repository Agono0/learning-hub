import type { Migration } from './runner'

/**
 * Plan copies (spec 19.14, PLN-232 rules 4 and 5): a shared study plan copied into the viewer's
 * own account (LIB-1 copy-into-account).
 *
 * `study_plans` is a single-row template, so a copy cannot be a second row there without
 * overwriting the viewer's own plan. A copy is its own small record instead: a new id, the viewer's
 * actor id, and only the fields the viewer was allowed to see (`copySharedPlan` in core builds
 * them). No column holds the share id, the source plan id or the sharer's id, so a copy cannot be
 * traced back to the share it came from (PLN-232 rule 5, PLN-237 rule 5).
 *
 * Number 686, reserved for section 6 slice S6-AD. Additive and idempotent.
 */
export const planCopiesMigration: Migration = {
  id: 686,
  name: 'plan-copies',
  up(ctx) {
    if (!ctx.hasTable('plan_copies')) {
      ctx.raw.exec(
        `CREATE TABLE plan_copies (
           id TEXT PRIMARY KEY NOT NULL,
           owner_id TEXT NOT NULL,
           title TEXT NOT NULL,
           course_name TEXT,
           blocks TEXT NOT NULL DEFAULT '[]',
           exam_date TEXT,
           created_at INTEGER NOT NULL
         )`,
      )
    }
    ctx.createIndex('plan_copies_owner_idx', 'plan_copies', ['owner_id'])
  },
}
