/**
 * 130, mental rotation attempts (spec 45, SPR-301).
 *
 * Reserved number: 130 was assigned to this change. Additive; no existing table is
 * altered and nothing reads the table until the spatial studio records an answer.
 *
 *   spatial_attempts  one row per answered mental rotation trial: the trial id,
 *                     the answer, whether it was right, the time taken and the
 *                     rotation angle. Append only. The studio reads the newest 50.
 *
 * Device-local (sync.ts SKIP_TABLES): attempts are a per-device practice log, and a
 * sync key would need the trial id to be globally unique, which it is not guaranteed
 * to be (it is built from Math.random and Date.now in the browser).
 */
import type { Migration } from './runner'

export const spatialAttemptsMigration: Migration = {
  id: 130,
  name: 'spatial-attempts',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "spatial_attempts" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "trial_id" TEXT NOT NULL,
      "user_response_congruent" INTEGER NOT NULL,
      "is_correct" INTEGER NOT NULL,
      "reaction_time_ms" INTEGER NOT NULL,
      "angular_disparity_deg" INTEGER NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.createIndex('spatial_attempts_created_idx', 'spatial_attempts', ['created_at'])
  },
}
