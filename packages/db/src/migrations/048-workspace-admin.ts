/**
 * 048, workspace tenancy and admin (bundle 9 slice 9g, spec 15.4/15.12/15.14).
 *
 * Nine additive tables: `workspaces` (the tenant registry, WCR-001),
 * `workspace_slug_redirects` (WCR-002 rule 6), `workspace_members` (ADX-001),
 * `workspace_roles` (custom roles, ADX-002), `workspace_invites` (token hash
 * only, INV-001 rule 8), `workspace_settings` (ADX-005),
 * `workspace_domains` (INV-004), `workspace_deletions` (ADX-006) and
 * `workspace_audit_log` (append-only, ADX-001 rule 10). Fresh databases get
 * them from `schema.ts`; this migration brings an existing database up
 * without touching a row of user data.
 *
 * Device-local by design (see sync.ts SKIP_TABLES): membership and invite
 * state mirrored from another device would double-seat a person or resurrect
 * a revoked invite.
 *
 * Number provisional: assigned 048 by the integrator (046 is #243, 047 is
 * bro's 3b); renumbers to the next free number on main if either lands
 * differently before this merges.
 */
import type { Migration } from './runner'

export const workspaceAdminMigration: Migration = {
  id: 48,
  name: 'workspace-admin',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "workspaces" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT NOT NULL,
      "slug" TEXT NOT NULL,
      "plan_id" TEXT NOT NULL DEFAULT 'free',
      "created_by" TEXT NOT NULL,
      "created_with" TEXT NOT NULL,
      "slug_change_count" INTEGER NOT NULL DEFAULT 0,
      "state" TEXT NOT NULL DEFAULT 'active',
      "created_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "workspaces_slug_idx" ON "workspaces" ("slug");`,
    )

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "workspace_slug_redirects" (
      "old_slug" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL REFERENCES "workspaces"("id"),
      "until" TEXT NOT NULL
    );`)
    ctx.createIndex('workspace_slug_redirects_ws_idx', 'workspace_slug_redirects', ['workspace_id'])

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "workspace_members" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL REFERENCES "workspaces"("id"),
      "email" TEXT NOT NULL,
      "display_name" TEXT NOT NULL,
      "role" TEXT NOT NULL,
      "state" TEXT NOT NULL DEFAULT 'active',
      "last_activity_date" TEXT,
      "joined_at" TEXT,
      "invited_by" TEXT,
      "removed_at" TEXT,
      "removal_branch" TEXT
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "workspace_members_ws_email_idx" ON "workspace_members" ("workspace_id", "email");`,
    )
    ctx.createIndex('workspace_members_ws_idx', 'workspace_members', ['workspace_id'])

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "workspace_roles" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL REFERENCES "workspaces"("id"),
      "name" TEXT NOT NULL,
      "base_role" TEXT NOT NULL,
      "capabilities" TEXT NOT NULL,
      "created_by" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "workspace_roles_ws_name_idx" ON "workspace_roles" ("workspace_id", "name");`,
    )

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "workspace_invites" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL REFERENCES "workspaces"("id"),
      "email" TEXT NOT NULL,
      "role" TEXT NOT NULL,
      "token_hash" TEXT NOT NULL,
      "invited_by" TEXT NOT NULL,
      "expires_at" TEXT NOT NULL,
      "accepted_at" TEXT,
      "accepted_by" TEXT,
      "revoked_at" TEXT,
      "resend_count" INTEGER NOT NULL DEFAULT 0,
      "last_sent_at" TEXT,
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "workspace_invites_token_idx" ON "workspace_invites" ("token_hash");`,
    )
    ctx.createIndex('workspace_invites_ws_email_idx', 'workspace_invites', [
      'workspace_id',
      'email',
    ])

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "workspace_settings" (
      "workspace_id" TEXT NOT NULL REFERENCES "workspaces"("id"),
      "key" TEXT NOT NULL,
      "value" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "updated_by" TEXT NOT NULL,
      PRIMARY KEY ("workspace_id", "key")
    );`)

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "workspace_domains" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL REFERENCES "workspaces"("id"),
      "domain" TEXT NOT NULL,
      "verified_at" TEXT,
      "method" TEXT,
      "verification_ok" INTEGER NOT NULL DEFAULT 0,
      "default_role" TEXT,
      "join_enabled" INTEGER NOT NULL DEFAULT 0,
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "workspace_domains_ws_domain_idx" ON "workspace_domains" ("workspace_id", "domain");`,
    )

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "workspace_deletions" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL REFERENCES "workspaces"("id"),
      "scheduled_at" TEXT NOT NULL,
      "scheduled_for" TEXT NOT NULL,
      "requested_by" TEXT NOT NULL,
      "canceled_at" TEXT,
      "canceled_by" TEXT,
      "confirmed_at" TEXT,
      "completed_at" TEXT
    );`)
    ctx.createIndex('workspace_deletions_ws_idx', 'workspace_deletions', ['workspace_id'])

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "workspace_audit_log" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "workspace_id" TEXT NOT NULL,
      "actor" TEXT NOT NULL,
      "action" TEXT NOT NULL,
      "target" TEXT NOT NULL,
      "old_value" TEXT,
      "new_value" TEXT,
      "at" TEXT NOT NULL
    );`)
    ctx.createIndex('workspace_audit_log_ws_at_idx', 'workspace_audit_log', ['workspace_id', 'at'])
  },
}
