import type { Migration } from './runner'

/**
 * 331, saved self-regulated learning sessions (spec 46.01 MTC-107).
 *
 * One row per finished SRL cycle: the three phase scores and the self evaluation the learner gave (0..1),
 * the attribution flag, and the maturity index, tier and goal attainment the SERVER derived from them, so a
 * row can always be re-derived and the index can be trended. `owner_id` is the principal's actor id from the
 * verified session, never a client field. Rows are never updated: a new cycle is a new row.
 *
 * Device-local for now (on the sync skip list), the same call as the other single-device study records.
 * Additive and idempotent.
 */
export const srlSessionsMigration: Migration = {
  id: 331,
  name: 'srl-sessions',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "srl_sessions" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "owner_id" TEXT NOT NULL,
      "challenge_id" TEXT,
      "forethought_score" REAL NOT NULL,
      "volitional_score" REAL NOT NULL,
      "attribution_score" REAL NOT NULL,
      "self_evaluation_score" REAL NOT NULL,
      "accurate_attribution" INTEGER NOT NULL,
      "maturity_index" REAL NOT NULL,
      "tier" TEXT NOT NULL,
      "goal_attainment" INTEGER NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "srl_sessions_owner_created_idx" ON "srl_sessions" ("owner_id", "created_at");`,
    )
  },
}
