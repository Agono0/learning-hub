import type { Migration } from './runner'

/**
 * Plan shares and their invites (spec 19.14, PLN-230 to PLN-237).
 *
 * Two tables, because a share and an invite are two different lifetimes: a share is the thing that
 * exists until the owner withdraws it, and an invite is one named person's permission to open it,
 * with its own expiry and its own acceptance. The rules for both already live in
 * `packages/core/src/share/plan-share.ts` and `plan-invite.ts`; this is the storage they were
 * written for and did not have (`docs/wiring-backlog.md` recorded the gap).
 *
 * What the columns deliberately cannot hold, because PLN-237 rule 2 forbids the shape and not just
 * the value: there is no view count, no last-viewed time, no IP, no user agent and no per-person
 * view table. `copy_count` is one integer for the whole share, which is a total with no identity
 * (PLN-237 rule 5), and `token_hash` is the sha256 of the token, so the table can never be read back
 * into a working link.
 *
 * Number 669, reserved for section 6 slice S6-J (LIB-1). Additive and idempotent: a fresh database
 * already has both tables from `schema.ts` through the runtime DDL, so every statement is guarded.
 */
export const planSharesMigration: Migration = {
  id: 669,
  name: 'plan-shares',
  up(ctx) {
    if (!ctx.hasTable('plan_shares')) {
      ctx.raw.exec(
        `CREATE TABLE plan_shares (
           id TEXT PRIMARY KEY NOT NULL,
           plan_id INTEGER NOT NULL,
           owner_id TEXT NOT NULL,
           token_hash TEXT NOT NULL,
           visibility TEXT NOT NULL,
           group_id TEXT,
           mode TEXT NOT NULL,
           include_exam_date INTEGER NOT NULL DEFAULT 0,
           include_targets INTEGER NOT NULL DEFAULT 0,
           allow_copy INTEGER NOT NULL DEFAULT 0,
           copy_count INTEGER NOT NULL DEFAULT 0,
           scope_changes TEXT NOT NULL DEFAULT '[]',
           created_at INTEGER NOT NULL,
           revoked_at INTEGER,
           revoked_reason TEXT
         )`,
      )
    }
    // One live-or-withdrawn row per token hash: a withdrawn link can never come back (PLN-234 rule 1).
    ctx.createIndex('plan_shares_token_uq', 'plan_shares', ['token_hash'], { unique: true })
    ctx.createIndex('plan_shares_plan_idx', 'plan_shares', ['plan_id'])
    ctx.createIndex('plan_shares_owner_idx', 'plan_shares', ['owner_id'])

    if (!ctx.hasTable('plan_share_invites')) {
      ctx.raw.exec(
        `CREATE TABLE plan_share_invites (
           id TEXT PRIMARY KEY NOT NULL,
           share_id TEXT NOT NULL REFERENCES plan_shares(id) ON DELETE CASCADE,
           recipient_handle TEXT NOT NULL,
           state TEXT NOT NULL,
           created_at INTEGER NOT NULL,
           expires_at INTEGER NOT NULL,
           accepted_at INTEGER,
           accepted_by TEXT,
           mode_override TEXT
         )`,
      )
    }
    ctx.createIndex('plan_share_invites_share_idx', 'plan_share_invites', ['share_id'])
  },
}
