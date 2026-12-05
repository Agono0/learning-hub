/**
 * 042, plans and usage (bundle 9 slice 9e, spec 15.2/15.3).
 *
 * Five additive tables: `workspace_entitlements` (plan, grants, restrictions,
 * resolve time), `usage_meters` (one row per meter/window/member),
 * `usage_corrections` (the only way a count changes after the fact),
 * `limit_changes` (audit for the limit table) and `seat_count_snapshots`.
 * Fresh databases get them from `schema.ts`; this migration brings an
 * existing database up without touching a row of user data.
 *
 * Device-local by design (see sync.ts SKIP_TABLES): entitlement and meter
 * state mirrored from another device would double-count usage and could
 * resurrect an expired grant.
 */
import type { Migration } from './runner'

export const plansUsageMigration: Migration = {
  id: 42,
  name: 'plans-usage',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "workspace_entitlements" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "workspace_id" TEXT NOT NULL DEFAULT 'local',
      "plan_id" TEXT NOT NULL DEFAULT 'free',
      "grants" TEXT NOT NULL DEFAULT '[]',
      "restrictions" TEXT NOT NULL DEFAULT '[]',
      "resolved_at" TEXT NOT NULL,
      "source" TEXT NOT NULL DEFAULT 'local-default',
      "had_trial" INTEGER NOT NULL DEFAULT 0,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.createIndex(
      'workspace_entitlements_workspace_idx',
      'workspace_entitlements',
      ['workspace_id'],
      { unique: true },
    )

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "usage_meters" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "workspace_id" TEXT NOT NULL DEFAULT 'local',
      "limit_key" TEXT NOT NULL,
      "window_start" TEXT NOT NULL,
      "window_end" TEXT,
      "member_id" TEXT NOT NULL DEFAULT '',
      "value" INTEGER NOT NULL DEFAULT 0,
      "unit" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.createIndex(
      'usage_meters_key_window_member_idx',
      'usage_meters',
      ['workspace_id', 'limit_key', 'window_start', 'member_id'],
      { unique: true },
    )

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "usage_corrections" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "workspace_id" TEXT NOT NULL DEFAULT 'local',
      "limit_key" TEXT NOT NULL,
      "window_start" TEXT,
      "old_value" INTEGER NOT NULL,
      "new_value" INTEGER NOT NULL,
      "reason" TEXT NOT NULL,
      "author" TEXT NOT NULL,
      "source" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.createIndex('usage_corrections_key_idx', 'usage_corrections', ['workspace_id', 'limit_key'])

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "limit_changes" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "table_version" INTEGER NOT NULL,
      "limit_key" TEXT NOT NULL,
      "field" TEXT NOT NULL,
      "old_value" TEXT NOT NULL,
      "new_value" TEXT NOT NULL,
      "reason" TEXT NOT NULL,
      "author" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.createIndex('limit_changes_key_idx', 'limit_changes', ['limit_key'])

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "seat_count_snapshots" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "workspace_id" TEXT NOT NULL DEFAULT 'local',
      "count" INTEGER NOT NULL,
      "breakdown" TEXT NOT NULL DEFAULT '[]',
      "taken_at" TEXT NOT NULL
    );`)
    ctx.createIndex('seat_count_snapshots_workspace_idx', 'seat_count_snapshots', [
      'workspace_id',
      'taken_at',
    ])
  },
}
