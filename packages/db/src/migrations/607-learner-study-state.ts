/**
 * 607, a learner's study-surface state on the server (Chunks and Resurface).
 *
 * Until now /chunks and /resurface kept the plan in the browser's localStorage, so a plan did not
 * follow the learner to another device and did not survive a cleared browser. One row per learner
 * and surface holds the state as JSON, with a revision that a write must name: a write made from
 * an older revision is refused with the current row instead of overwriting it.
 *
 * Additive and idempotent. The browser copy becomes a cache; nothing is dropped here.
 */
import type { Migration } from './runner'

export const learnerStudyStateMigration: Migration = {
  id: 607,
  name: 'learner-study-state',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "learner_study_state" (
      "actor_id" text NOT NULL,
      "surface" text NOT NULL,
      "state_json" text NOT NULL,
      "revision" integer NOT NULL,
      "updated_at" text NOT NULL,
      PRIMARY KEY ("actor_id", "surface")
    )`)
  },
}
