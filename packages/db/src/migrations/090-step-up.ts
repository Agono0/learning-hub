/**
 * 090, step-up proofs (spec 11.31, PRM-351 to PRM-353).
 *
 * Two additive tables. `step_up_proofs` holds one row per fresh proof, so the five minute window
 * and the "which action was it for" rule are facts in the database rather than in memory.
 * `step_up_failures` holds the failed attempts the lock is counted from, so three wrong proofs
 * inside ten minutes survive a page reload and lock the action, not the session.
 *
 * Number from this lane's block (088 to 093). Fresh databases get both tables from `schema.ts`;
 * this brings an existing one up without touching a row.
 */
import type { Migration } from './runner'

export const stepUpMigration: Migration = {
  id: 90,
  name: 'step-up',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "step_up_proofs" (
      "id" TEXT PRIMARY KEY,
      "session_id" TEXT NOT NULL,
      "action" TEXT NOT NULL,
      "method" TEXT NOT NULL,
      "at" TEXT NOT NULL
    );`)
    ctx.createIndex('step_up_proofs_session_idx', 'step_up_proofs', ['session_id', 'at'])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "step_up_failures" (
      "id" TEXT PRIMARY KEY,
      "session_id" TEXT NOT NULL,
      "action" TEXT NOT NULL,
      "at" TEXT NOT NULL
    );`)
    ctx.createIndex('step_up_failures_session_idx', 'step_up_failures', [
      'session_id',
      'action',
      'at',
    ])
  },
}
