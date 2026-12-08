import type { Migration } from './runner'

/**
 * 809, the pairing between two people (spec 08 file 36, AMB-3400/3402, F20). Number allocated in
 * `docs/migrations/reserved.md`.
 *
 * One new table, additive and idempotent. The transport is the app's own HTTP API with short
 * polling, decided 2026-12-08 in `docs/roadmap/area-4-focus-sessions-and-notes.md:295`, so this is
 * the state a poll reads and nothing else: who invited whom, who has confirmed, whether it is
 * running, and the planned end.
 *
 * `invited_at_ms` is also the creation time - a pairing has no history before the invite, so a
 * second timestamp column would be a second answer to when it started. There is no `expires_at`:
 * an invite expires `INVITE_EXPIRY_MINUTES` after it was sent, and that constant stays the one
 * answer rather than being copied into a column that drifts the day it moves. There is no column
 * for a subject, a break rhythm or a scene, because `privacy.ts` fixes the frame at `running`,
 * `ended` and `plannedEndMs`; a pairing that starts carrying a fourth fact has changed the privacy
 * contract, not the schema.
 *
 * The three indexes are the three questions asked of the table: the invite waiting for one person
 * (and the pairing they are in), the invite one person sent, and the workspace's own rows for the
 * sweep that marks unanswered invites expired. An expired row is marked, never deleted, so "they
 * did not answer" stays sayable.
 */
export const focusPairingsMigration: Migration = {
  id: 809,
  name: 'focus-pairings',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "focus_pairings" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "workspace_id" TEXT NOT NULL,
      "invited_by" TEXT NOT NULL,
      "invited" TEXT NOT NULL,
      "confirmed" TEXT NOT NULL DEFAULT '[]',
      "status" TEXT NOT NULL DEFAULT 'invited',
      "invited_at_ms" INTEGER NOT NULL,
      "starts_at_ms" INTEGER,
      "planned_end_ms" INTEGER NOT NULL DEFAULT 0,
      "ended_at_ms" INTEGER
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "focus_pairings_invited_idx" ON "focus_pairings" ("invited", "status");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "focus_pairings_invited_by_idx" ON "focus_pairings" ("invited_by", "status");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "focus_pairings_workspace_idx" ON "focus_pairings" ("workspace_id", "status", "invited_at_ms");`,
    )
  },
}
