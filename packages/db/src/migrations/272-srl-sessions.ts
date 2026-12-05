/**
 * 272, SRL sessions (lane B4, spec 46.01 MTC-107).
 *
 * One row per sitting of the self-regulated learning studio: the forethought plan the learner set and,
 * on completion, the maturity index that came out of it. The studio keeps its state in the browser, so
 * today a reload loses the session and no index history can be trended; this table is the record a host
 * reads back. Additive and idempotent; the history is `(owner_id, started_at)` ordered.
 */
import type { Migration } from './runner'

export const srlSessionsMigration: Migration = {
  id: 272,
  name: 'srl-sessions',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "srl_sessions" (
      "id" TEXT PRIMARY KEY,
      "owner_id" TEXT NOT NULL,
      "challenge_id" TEXT NOT NULL,
      "goal_orientation" TEXT NOT NULL,
      "goal_statement" TEXT NOT NULL,
      "copes_json" TEXT NOT NULL,
      "checkpoint_ids_json" TEXT NOT NULL,
      "attribution_id" TEXT,
      "self_evaluation" REAL NOT NULL DEFAULT 0.5,
      "adaptive_plan" TEXT NOT NULL DEFAULT '',
      "status" TEXT NOT NULL DEFAULT 'active',
      "started_at" TEXT NOT NULL,
      "completed_at" TEXT,
      "metrics_json" TEXT
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "srl_sessions_owner_started_idx" ON "srl_sessions" ("owner_id", "started_at");`,
    )
  },
}
