import type { Migration } from './runner'

/**
 * 433, invite states and rate counters (L5d, spec 11 PRM-021 to PRM-025).
 *
 * Adds `extended_at` to `workspace_invites` (PRM-024 rule 3: one +7 day
 * extension per invite) and the `invite_rate_counters` table (PRM-025 rule
 * 4: attempt counters live in the database so a restart never resets them).
 * Additive and idempotent. Device-local like the invites table.
 */
export const inviteStatesAndCountersMigration: Migration = {
  id: 433,
  name: 'invite-states-and-counters',
  up(ctx) {
    ctx.addColumn('workspace_invites', 'extended_at', 'TEXT')
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "invite_rate_counters" (
      "scope" TEXT NOT NULL,
      "scope_id" TEXT NOT NULL,
      "window_start" TEXT NOT NULL,
      "count" INTEGER NOT NULL DEFAULT 0
    );`)
    ctx.raw.exec(`CREATE UNIQUE INDEX IF NOT EXISTS "invite_rate_counters_pk"
      ON "invite_rate_counters" ("scope", "scope_id", "window_start");`)
  },
}
