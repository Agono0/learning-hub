import type { Migration } from './runner'

/**
 * 623, the tables behind plan sharing (19.14, PLN-230 to PLN-237).
 *
 * `packages/core/src/share/plan-share.ts` and `plan-invite.ts` have taken these rows as input since
 * they were written, and `plan-view.ts` builds the viewer's payload from them, but no table existed,
 * so nothing could call any of them (docs/wiring-backlog.md:92).
 *
 *   plan_shares           one row per shared plan. `token_hash` is unique across the whole table,
 *                         withdrawn rows included, so a link that was withdrawn can never be
 *                         reissued (PLN-234 rule 1). The token itself is never stored. `scope_json`
 *                         is the owner's scope; `scope_changes_json` the mode switches with their
 *                         times (PLN-235 rule 8). A withdrawal sets `revoked_at` and keeps the row.
 *   plan_share_invites    one row per named recipient. `recipient_handle` is the handle as the owner
 *                         typed it, which is what the owner sees later (PLN-237 rule 4); `state` is
 *                         pending | accepted | revoked | expired, and `expires_at` is the time the
 *                         reader treats a pending invite as expired (PLN-231 rule 3).
 *
 * There is no view count, no last-viewed column and no per-person viewer table, and no place to put
 * one (PLN-237 rules 2 and 5). `plan_id` is not a foreign key: the study plan store is a single row
 * that a rebuild replaces, and a share must not be deleted by a store that does not know about it.
 *
 * Number: written as 614 when main was at 613. 615 (shred proof chain), 617 (session away), 618 (tax
 * exemption), 619 (capture mail) and 620 (capture conversion) all landed during the same review, and
 * 621 and 622 were claimed on other branches, so the pair takes 623 and 624, read off main at merge
 * time.
 *
 * Additive: no existing table changes. An install with no shares reads as "nothing shared".
 */
export const planSharesMigration: Migration = {
  id: 623,
  name: 'plan-shares',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS plan_shares (
        id TEXT PRIMARY KEY,
        plan_id INTEGER NOT NULL,
        owner_id TEXT NOT NULL,
        token_hash TEXT NOT NULL,
        visibility TEXT NOT NULL,
        group_id TEXT,
        scope_json TEXT NOT NULL,
        scope_changes_json TEXT NOT NULL DEFAULT '[]',
        created_at INTEGER NOT NULL,
        revoked_at INTEGER,
        revoked_reason TEXT
      );
      CREATE UNIQUE INDEX IF NOT EXISTS plan_shares_token_idx ON plan_shares (token_hash);
      CREATE INDEX IF NOT EXISTS plan_shares_plan_idx ON plan_shares (plan_id, created_at);
      CREATE INDEX IF NOT EXISTS plan_shares_owner_idx ON plan_shares (owner_id, created_at);

      CREATE TABLE IF NOT EXISTS plan_share_invites (
        id TEXT PRIMARY KEY,
        share_id TEXT NOT NULL,
        recipient_handle TEXT NOT NULL,
        state TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        accepted_at INTEGER,
        accepted_by TEXT,
        mode_override TEXT
      );
      CREATE INDEX IF NOT EXISTS plan_share_invites_share_idx
        ON plan_share_invites (share_id, created_at);
    `)
  },
}
