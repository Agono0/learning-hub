/**
 * 523, collaboration sessions and notification routing (spec 09, COL-004, COL-090, COL-174, COL-394,
 * COL-395, COL-455, COL-1284).
 *
 * Three additive changes:
 *
 *   collab_sessions     a session row per page session, with when it opened, when it closed and why.
 *                       `presence_sessions` is one row per tab and answers "who is here now"; nothing in
 *                       the tree answered "did this session happen, and why did it end", which is what
 *                       COL-1284 asks for. The table is created here and written by the collaboration
 *                       session route, which lands on its own; nothing in this tree writes it yet.
 *   notification_routes one override per person per piece of content, so turning one deck down means
 *                       that deck and not the class (COL-455).
 *   notification_log    four nullable columns: the closed event class, the target, and the reason a
 *                       row was delivered or dropped (COL-090 rules 2 and 6). Existing rows read as
 *                       null, which is honest: they were written before a class existed.
 *
 * Number 523: `docs/migrations/reserved.md` on main says 517 is the next to hand out and that anything
 * above 522 is 523 and up, since #1438 holds 518 to 522 on its head. Renumber at merge if that changes.
 *
 * Idempotent and guarded: a fresh database already has these from `schema.ts` through drizzle-kit push
 * and the webview's runtime DDL.
 */
import type { Migration } from './runner'

export const collabSessionsAndRoutingMigration: Migration = {
  id: 523,
  name: 'collab-sessions-and-routing',
  up(ctx) {
    if (!ctx.hasTable('collab_sessions')) {
      ctx.raw.exec(
        `CREATE TABLE collab_sessions (
           id TEXT PRIMARY KEY,
           page_id TEXT NOT NULL,
           opened_by TEXT NOT NULL,
           started_at INTEGER NOT NULL,
           closed_at INTEGER,
           close_reason TEXT,
           last_seq INTEGER NOT NULL DEFAULT 0
         )`,
      )
    }
    ctx.createIndex('collab_sessions_page_idx', 'collab_sessions', ['page_id', 'started_at'])

    if (!ctx.hasTable('notification_routes')) {
      ctx.raw.exec(
        `CREATE TABLE notification_routes (
           id INTEGER PRIMARY KEY AUTOINCREMENT,
           owner_id TEXT NOT NULL,
           content_kind TEXT NOT NULL,
           content_key TEXT NOT NULL,
           channel TEXT NOT NULL,
           updated_at TEXT NOT NULL
         )`,
      )
    }
    ctx.createIndex(
      'notification_routes_uq',
      'notification_routes',
      ['owner_id', 'content_kind', 'content_key'],
      { unique: true },
    )
    ctx.createIndex('notification_routes_owner_idx', 'notification_routes', [
      'owner_id',
      'updated_at',
    ])

    ctx.addColumn('notification_log', 'event_class', 'TEXT')
    ctx.addColumn('notification_log', 'target_kind', 'TEXT')
    ctx.addColumn('notification_log', 'target_id', 'TEXT')
    ctx.addColumn('notification_log', 'reason', 'TEXT')
  },
}
