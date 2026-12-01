import type { Migration } from './runner'

/**
 * 416, page access grants and share links (L5c, spec 11 PRM-004 to PRM-011, PRM-107).
 *
 * `access_grants` holds one row per principal and page: scope (this page or its tree), the role,
 * allow or deny, and an absolute expiry. `access_links` holds the share links; only the SHA-256 of
 * the token is stored (PRM-010), so the link cannot be rebuilt from the database. Neither table
 * references the page tables, which other lanes own; a page id is a plain string. Additive and
 * idempotent. Device-local, like the audit log.
 */
export const accessGrantsMigration: Migration = {
  id: 492,
  name: 'access-grants',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "access_grants" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "page_id" TEXT NOT NULL,
      "scope" TEXT NOT NULL DEFAULT 'page',
      "principal_kind" TEXT NOT NULL DEFAULT 'user',
      "principal_id" TEXT NOT NULL,
      "role" TEXT NOT NULL,
      "effect" TEXT NOT NULL DEFAULT 'allow',
      "expires_at_ms" INTEGER,
      "created_by" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.createIndex(
      'access_grants_principal_uq',
      'access_grants',
      ['workspace_id', 'page_id', 'principal_kind', 'principal_id'],
      { unique: true },
    )
    ctx.createIndex('access_grants_page_idx', 'access_grants', ['workspace_id', 'page_id'])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "access_links" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "page_id" TEXT NOT NULL,
      "token_hash" TEXT NOT NULL,
      "role" TEXT NOT NULL,
      "expires_at_ms" INTEGER,
      "revoked_at_ms" INTEGER,
      "created_by" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.createIndex('access_links_hash_uq', 'access_links', ['token_hash'], { unique: true })
    ctx.createIndex('access_links_page_idx', 'access_links', ['workspace_id', 'page_id'])
  },
}
