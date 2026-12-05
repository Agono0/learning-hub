/**
 * 043, plan lifecycle (bundle 9 slice 9f, spec 15.10/15.15/15.24).
 *
 * Six additive tables: `limit_versions` (versioned limit values, LIM-001),
 * `limit_warnings` (fired approaching thresholds, LMT-001),
 * `warning_dismissals` (per member per threshold per cycle, LMT-002),
 * `notice_sends` and `notice_dismissals` (limit-change notices, LIM-003) and
 * `over_limit_events` (enter/clear events; the state itself is computed,
 * DGL-001). Fresh databases get them from `schema.ts`; this migration brings
 * an existing database up without touching a row of user data.
 *
 * Device-local by design (see sync.ts SKIP_TABLES): warning and notice rows
 * mirrored from another device would double-notify, and an over-limit event
 * computed from one device's meters says nothing about another's.
 *
 * Number provisional: bro's 2b also holds 043; whichever PR merges second
 * renumbers to the next free number on main at that time.
 */
import type { Migration } from './runner'

export const planLifecycleMigration: Migration = {
  id: 43,
  name: 'plan-lifecycle',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "limit_versions" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "limit_key" TEXT NOT NULL,
      "value" TEXT NOT NULL,
      "unit" TEXT NOT NULL,
      "effective_from" TEXT NOT NULL,
      "note" TEXT NOT NULL,
      "author" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.createIndex('limit_versions_key_from_idx', 'limit_versions', [
      'limit_key',
      'effective_from',
    ])

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "limit_warnings" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "workspace_id" TEXT NOT NULL DEFAULT 'local',
      "limit_key" TEXT NOT NULL,
      "share" REAL NOT NULL,
      "cycle" TEXT NOT NULL,
      "usage" INTEGER NOT NULL,
      "limit_value" INTEGER NOT NULL,
      "fired_at" TEXT NOT NULL
    );`)
    ctx.createIndex(
      'limit_warnings_unique_idx',
      'limit_warnings',
      ['workspace_id', 'limit_key', 'share', 'cycle'],
      { unique: true },
    )

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "warning_dismissals" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "workspace_id" TEXT NOT NULL DEFAULT 'local',
      "member_id" TEXT NOT NULL DEFAULT 'local',
      "limit_key" TEXT NOT NULL,
      "share" REAL NOT NULL,
      "cycle" TEXT NOT NULL,
      "dismissed_at" TEXT NOT NULL
    );`)
    ctx.createIndex(
      'warning_dismissals_unique_idx',
      'warning_dismissals',
      ['workspace_id', 'member_id', 'limit_key', 'share', 'cycle'],
      { unique: true },
    )

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "notice_sends" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "workspace_id" TEXT NOT NULL,
      "change_key" TEXT NOT NULL,
      "limit_key" TEXT NOT NULL,
      "old_value" TEXT NOT NULL,
      "new_value" TEXT NOT NULL,
      "effective_date" TEXT NOT NULL,
      "cause" TEXT NOT NULL,
      "sent_at" TEXT NOT NULL
    );`)
    ctx.createIndex('notice_sends_change_idx', 'notice_sends', ['change_key', 'workspace_id'])

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "notice_dismissals" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "workspace_id" TEXT NOT NULL DEFAULT 'local',
      "admin_id" TEXT NOT NULL DEFAULT 'local',
      "change_key" TEXT NOT NULL,
      "dismissed_at" TEXT NOT NULL
    );`)
    ctx.createIndex(
      'notice_dismissals_unique_idx',
      'notice_dismissals',
      ['workspace_id', 'admin_id', 'change_key'],
      { unique: true },
    )

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "over_limit_events" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "workspace_id" TEXT NOT NULL DEFAULT 'local',
      "kind" TEXT NOT NULL,
      "usage_json" TEXT NOT NULL,
      "at" TEXT NOT NULL
    );`)
    ctx.createIndex('over_limit_events_workspace_idx', 'over_limit_events', ['workspace_id', 'at'])
  },
}
