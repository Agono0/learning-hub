import type { Migration } from './runner'

/**
 * Invitation mail delivery events (WS-2, MLG-001 to MLG-003).
 *
 * Append-only: one row per mail system event or owner resend, so the state a row shows is the last
 * event and the send count is the resends after the first send. The rules live in
 * `core/admin/invite-mail.ts`; this table only remembers what the mail system reported.
 *
 * Number 664, reserved for section 6 slice E. Additive and idempotent.
 */
export const inviteMailEventsMigration: Migration = {
  id: 664,
  name: 'invite-mail-events',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS invite_mail_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        workspace_id TEXT NOT NULL REFERENCES workspaces(id),
        invite_id TEXT NOT NULL,
        address TEXT NOT NULL,
        state TEXT NOT NULL,
        bounce_kind TEXT,
        actor_id TEXT,
        source TEXT NOT NULL,
        at TEXT NOT NULL
      );
    `)
    ctx.createIndex('invite_mail_events_ws_invite_idx', 'invite_mail_events', [
      'workspace_id',
      'invite_id',
    ])
  },
}
